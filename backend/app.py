from flask import Flask, jsonify, request, session
from flask_cors import CORS
import sqlite3
from database import DB_PATH, create_database
from werkzeug.security import generate_password_hash, check_password_hash

import secrets
import os

app = Flask(__name__)
create_database()
app.secret_key = os.environ.get("SECRET_KEY") or secrets.token_hex(32)
if os.environ.get("PRODUCTION") == "true":
    app.config["SESSION_COOKIE_SECURE"] = True
    app.config["SESSION_COOKIE_SAMESITE"] = "None"
    app.config["SESSION_COOKIE_HTTPONLY"] = True

frontend_url = os.environ.get("FRONTEND_URL", "http://localhost:5173")

CORS(
    app,
    origins=["http://localhost:5173", frontend_url],
    supports_credentials=True
)
def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "message": "DevHire Backend is Running"
    })

@app.route("/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}

    name = data.get("name", "").strip()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not name or not email or not password:
        return jsonify({
            "message": "All fields are required"
        }), 400

    if len(password) < 8:
        return jsonify({
            "message": "Password must have at least 8 characters"
        }), 400

    password_hash = generate_password_hash(password)

    conn = get_db_connection()

    try:
        conn.execute(
            "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
            (name, email, password_hash)
        )
        conn.commit()

        return jsonify({
            "message": "Registration successful"
        }), 201

    except sqlite3.IntegrityError:
        return jsonify({
            "message": "Email already registered"
        }), 409

    finally:
        conn.close()
        
@app.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}

    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not email or not password:
        return jsonify({
            "message": "Email and password are required"
        }), 400

    conn = get_db_connection()

    user = conn.execute(
        "SELECT * FROM users WHERE email = ?",
        (email,)
    ).fetchone()

    conn.close()

    if user is None or not check_password_hash(
        user["password_hash"], password
    ):
        return jsonify({
            "message": "Invalid email or password"
        }), 401
    session.clear()
    session["user_id"] = user["id"]
    session["user_email"] = user["email"]
    return jsonify({
        "message": "Login successful",
        "user": {
            "id": user["id"],
            "name": user["name"],
            "email": user["email"]
        }
    }), 200
@app.route("/me", methods=["GET"])
def me():
    if "user_id" not in session:
        return jsonify({
            "message": "Not logged in"
        }), 401

    return jsonify({
        "user": {
            "id": session["user_id"],
            "email": session["user_email"]
        }
    }), 200
@app.route("/logout", methods=["POST"])
def logout():
    session.clear()

    return jsonify({
        "message": "Logout successful"
    }), 200
@app.route("/saved-jobs", methods=["GET"])
def get_saved_jobs():
    if "user_id" not in session:
        return jsonify({"message": "Not logged in"}), 401

    conn = get_db_connection()

    rows = conn.execute(
        "SELECT job_id FROM saved_jobs WHERE user_id = ?",
        (session["user_id"],)
    ).fetchall()

    conn.close()

    return jsonify({
        "saved_jobs": [row["job_id"] for row in rows]
    }), 200
@app.route("/saved-jobs", methods=["POST"])
def save_job():
    if "user_id" not in session:
        return jsonify({"message": "Not logged in"}), 401

    data = request.get_json(silent=True) or {}
    job_id = data.get("job_id")

    if type(job_id) is not int or job_id <= 0:
        return jsonify({"message": "Valid Job ID required"}), 400

    conn = get_db_connection()

    conn.execute(
        "INSERT OR IGNORE INTO saved_jobs (user_id, job_id) VALUES (?, ?)",
        (session["user_id"], job_id)
    )

    conn.commit()
    conn.close()

    return jsonify({"message": "Job saved successfully"}), 200
@app.route("/saved-jobs/<int:job_id>", methods=["DELETE"])
def delete_saved_job(job_id):
    if "user_id" not in session:
        return jsonify({"message": "Not logged in"}), 401

    conn = get_db_connection()

    conn.execute(
        "DELETE FROM saved_jobs WHERE user_id = ? AND job_id = ?",
        (session["user_id"], job_id)
    )

    conn.commit()
    conn.close()

    return jsonify({"message": "Job removed successfully"}), 200

@app.route("/applied-jobs", methods=["GET"])
def get_applied_jobs():
    if "user_id" not in session:
        return jsonify({"message": "Not logged in"}), 401

    conn = get_db_connection()

    rows = conn.execute(
        "SELECT job_id FROM applied_jobs WHERE user_id = ?",
        (session["user_id"],)
    ).fetchall()

    conn.close()

    return jsonify({
        "applied_jobs": [row[0] for row in rows]
    }), 200


@app.route("/applied-jobs", methods=["POST"])
def apply_job():
    if "user_id" not in session:
        return jsonify({"message": "Not logged in"}), 401

    data = request.get_json(silent=True) or {}
    job_id = data.get("job_id")

    if type(job_id) is not int or job_id <= 0:
        return jsonify({"message": "Invalid job ID"}), 400

    conn = get_db_connection()

    conn.execute(
        "INSERT OR IGNORE INTO applied_jobs (user_id, job_id) VALUES (?, ?)",
        (session["user_id"], job_id)
    )

    conn.commit()
    conn.close()

    return jsonify({"message": "Job applied successfully"}), 200
if __name__ == "__main__":
    
    app.run(debug=True, port=5000, use_reloader=False)
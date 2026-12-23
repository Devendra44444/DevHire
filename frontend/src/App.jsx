import { useState, useEffect } from 'react'

import './App.css'

const jobs = [
  {
    id: 1,
    title: "Python Developer",
    company: "TechNova",
    location: "Bengaluru",
    salary: "₹20,000/month",
    type: "Full Time | Fresher"
  },
  {
    id: 2,
    title: "React Developer Intern",
    company: "CodeCraft",
    location: "Hyderabad",
    salary: "₹12,000/month",
    type: "Internship | Fresher"
  },
  {
    id: 3,
    title: "Full Stack Developer",
    company: "WebStack",
    location: "Remote",
    salary: "₹25,000/month",
    type: "Full Time | Fresher"
  },
  {
    id: 4,
    title: "Frontend Developer Intern",
    company: "PixelSoft",
    location: "Bengaluru",
    salary: "₹10,000/month",
    type: "Internship | Fresher"
  }
]


function App() {
  const [showLogin, setShowLogin] = useState(false)
  const [isLoggedIn, setIsLoggedIn] = useState(false)
const [userEmail, setUserEmail] = useState('')
const [isRegister, setIsRegister] = useState(false)


const [searchTitle, setSearchTitle] = useState('')
const [searchLocation, setSearchLocation] = useState('')
const [filteredJobs, setFilteredJobs] = useState(jobs)
const [selectedJob, setSelectedJob] = useState(null)
const [isSubmitted, setIsSubmitted] = useState(false)
const [appliedJobs, setAppliedJobs] = useState([])
const [savedJobs, setSavedJobs] = useState([])
useEffect(() => {
  if (!isLoggedIn) {
    
    return
  }

  const loadSavedJobs = async () => {
    try {
      const response = await fetch(
        'https://devhire-backend-1fg2.onrender.com/saved-jobs',
        {
          credentials: 'include',
        }
      )

      if (response.ok) {
        const data = await response.json()

        setSavedJobs(
          jobs.filter((job) =>
            data.saved_jobs.includes(job.id)
          )
        )
      }
    } catch (error) {
      console.error(error)
    }
  }

  loadSavedJobs()
}, [isLoggedIn])

useEffect(() => {
  const checkSession = async () => {
    try {
      const response = await fetch(
        'https://devhire-backend-1fg2.onrender.com/me',
        {
          credentials: 'include',
        }
      )

      if (response.ok) {
        const data = await response.json()
        setIsLoggedIn(true)
        setUserEmail(data.user.email)
      } else {
        setIsLoggedIn(false)
        setUserEmail('')
      }
    } catch (error) {
      console.error(error)
    }
  }

  checkSession()
}, [])
useEffect(() => {
  if (!isLoggedIn) {
    return
  }

  let active = true

  const loadAppliedJobs = async () => {
    try {
      const response = await fetch(
        'https://devhire-backend-1fg2.onrender.com/applied-jobs',
        {
          credentials: 'include',
        }
      )

      if (response.ok) {
        const data = await response.json()

        if (active) {
          setAppliedJobs(
            jobs.filter((job) =>
              data.applied_jobs.includes(job.id)
            )
          )
        }
      }
    } catch (error) {
      console.error(error)
    }
  }

  loadAppliedJobs()

  return () => {
    active = false
  }
}, [isLoggedIn])
const handleApplyJob = (job) => {
  if (!isLoggedIn) {
    setIsRegister(false)
    setShowLogin(true)
    return
  }

  setSelectedJob(job)
}
const handleSaveJob = async (job) => {
  if (!isLoggedIn) {
    setIsRegister(false)
    setShowLogin(true)
    return
  }

  const alreadySaved = savedJobs.some(
    (item) => item.id === job.id
  )

  try {
    const response = await fetch(
      alreadySaved
        ? `https://devhire-backend-1fg2.onrender.com/saved-jobs/${job.id}`
        : 'https://devhire-backend-1fg2.onrender.com/saved-jobs',
      {
        method: alreadySaved ? 'DELETE' : 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: alreadySaved
          ? undefined
          : JSON.stringify({ job_id: job.id }),
      }
    )

    if (response.ok) {
      if (alreadySaved) {
        setSavedJobs((prev) =>
          prev.filter((item) => item.id !== job.id)
        )
      } else {
        setSavedJobs((prev) => [...prev, job])
      }
    }
  } catch (error) {
    console.error(error)
  }
}
const handleAuthSubmit = async (e) => {
  e.preventDefault()

  const formData = new FormData(e.currentTarget)

  const name = formData.get('name')
  const email = formData.get('email')
  const password = formData.get('password')

  const endpoint = isRegister ? '/register' : '/login'

  try {
    const response = await fetch(
      `https://devhire-backend-1fg2.onrender.com${endpoint}`,
      {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        
        body: JSON.stringify({
          name,
          email,
          password,
        }),
      }
    )

    const data = await response.json()

    if (!response.ok) {
      alert(data.message)
      return
    }

    alert(data.message)

    if (isRegister) {
      setIsRegister(false)
    } else {
      setIsLoggedIn(true)
      setUserEmail(data.user.email)
      setShowLogin(false)
    }
  } catch (error) {
    console.error(error)
    alert('Unable to connect to server')
  }
}
const handleSearch = () => {
  const result = jobs.filter((job) =>
    job.title.toLowerCase().includes(
      searchTitle.toLowerCase().trim()
    ) &&
    job.location.toLowerCase().includes(
      searchLocation.toLowerCase().trim()
    )
  )

  setFilteredJobs(result)
}

const handleSubmit = async (e) => {
  e.preventDefault()

  if (!selectedJob) return

  try {
    const response = await fetch(
      'https://devhire-backend-1fg2.onrender.com/applied-jobs',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          job_id: selectedJob.id,
        }),
      }
    )

    if (response.ok) {
      setAppliedJobs((prevJobs) => {
        const alreadyApplied = prevJobs.some(
          (job) => job.id === selectedJob.id
        )

        if (alreadyApplied) {
          return prevJobs
        }

        return [...prevJobs, selectedJob]
      })

      setIsSubmitted(true)
    } else {
      alert('Application failed')
    }
  } catch (error) {
    console.error(error)
    alert('Unable to connect to server')
  }
}


  return (
    <div>
      <nav className="navbar">
        <h1 className="logo">DevHire</h1>

        <ul className="nav-links">
  <li><a href="#home">Home</a></li>
  <li><a href="#jobs">Jobs</a></li>
  <li><a href="#internships">Internships</a></li>
  <li><a href="#saved-jobs">Saved Jobs</a></li>
  
  <li><a href="#about">About</a></li>
</ul>

       {isLoggedIn ? (
  <div className="user-section">
    <span className="welcome-user">
      Welcome, {userEmail.split('@')[0]}
    </span>

    <button
      className="login-btn"
      onClick={async () => {
  try {
    const response = await fetch(
      'https://devhire-backend-1fg2.onrender.com/logout',
      {
        method: 'POST',
        credentials: 'include',
      }
    )

    if (response.ok) {
      setIsLoggedIn(false)
      setUserEmail('')
      setSavedJobs([])
      setAppliedJobs([])
    } else {
      alert('Logout failed')
    }
  } catch (error) {
    console.error(error)
    alert('Unable to connect to server')
  }
}}
    >
      Logout
    </button>
  </div>
) : (
  <button
    className="login-btn"
    onClick={() => {
      setShowLogin(true)
      setIsRegister(false)
    }}
  >
    Login
  </button>
)}
      </nav>

      <section className="hero" id="home">
        <h1>Find Your Dream Job</h1>
        <p>Discover jobs and internships for your future.</p>
        
<div className="search-box">
  <input
  type="text"
  placeholder="Job title or skill"
  value={searchTitle}
  onChange={(e) => setSearchTitle(e.target.value)}
/>

  <input
  type="text"
  placeholder="Enter location"
  value={searchLocation}
  onChange={(e) => setSearchLocation(e.target.value)}
/>

  <button className="search-btn" onClick={handleSearch}>
  Search Jobs
</button>
</div>

<p className="popular-searches">
  Popular: Python, React, Frontend, Internships
</p>

      </section>

<section className="jobs-section" id="jobs">
  <h2>Latest Job Openings</h2>
  <p>Explore opportunities to start your career</p>
  <p className="jobs-count">
  {filteredJobs.length} Jobs Found
</p>
<p className="saved-count">
  Saved Jobs: {savedJobs.length}
</p>
<p className="applied-count">
  Applied Jobs: {appliedJobs.length}
</p>
  
{filteredJobs.length === 0 && (
  <div className="no-jobs">
    <h2>No Jobs Found</h2>
    <p>Try searching with a different keyword.</p>
  </div>
)}

<div className="jobs-container">
 {filteredJobs.map((job) => (
    <div className="job-card" key={job.id}>
      <h3>{job.title}</h3>
      <p>{job.company}</p>
      <p>{job.location}</p>
      <p>{job.salary}</p>
      <p>{job.type}</p>
      
<button
  className="apply-btn"
  onClick={() => handleApplyJob(job)}
  disabled={appliedJobs.some((item) => item.id === job.id)}
>
  {appliedJobs.some((item) => item.id === job.id)
    ? "Applied ✓"
    : "Apply Now"}
</button>
<button
  className="save-btn"
  onClick={() => handleSaveJob(job)}
>
  {savedJobs.some((item) => item.id === job.id)
    ? "Saved ✓"
    : "Save Job"}
</button>

    </div>
  ))}
</div>

</section>
<section className="jobs-section" id="saved-jobs">
  <h2>Saved Jobs ({savedJobs.length})</h2>

  {savedJobs.length === 0 && (
    <p>You haven't saved any jobs yet.</p>
  )}

  <div className="jobs-container">
    {savedJobs.map((job) => (
      <div className="job-card" key={job.id}>
        <h3>{job.title}</h3>
        <p>{job.company}</p>
        <p>{job.location}</p>
        <p>{job.salary}</p>
        <p>{job.type}</p>

        <button
  className="apply-btn"
  onClick={() => handleApplyJob(job)}
  disabled={appliedJobs.some((item) => item.id === job.id)}
>
  {appliedJobs.some((item) => item.id === job.id)
    ? "Applied ✓"
    : "Apply Now"}
</button>

        <button
          className="save-btn"
          onClick={() => handleSaveJob(job)}
        >
          Remove Job
        </button>
      </div>
    ))}
  </div>
</section>
<section className="jobs-section" id="internships">
  <h2>Latest Internships</h2>
  <p>Start your career with internship opportunities</p>

  <div className="jobs-container">
    {jobs.filter((job) =>
      job.type.includes("Internship")
    ).map((job) => (
      <div className="job-card" key={job.id}>
        <h3>{job.title}</h3>
        <p>{job.company}</p>
        <p>{job.location}</p>
        <p>{job.salary}</p>
        <p>{job.type}</p>

        <button
  className="apply-btn"
  onClick={() => handleApplyJob(job)}
  disabled={appliedJobs.some((item) => item.id === job.id)}
>
  {appliedJobs.some((item) => item.id === job.id)
    ? "Applied ✓"
    : "Apply Now"}
</button>
        <button
  className="save-btn"
  onClick={() => handleSaveJob(job)}
>
  {savedJobs.some((item) => item.id === job.id)
    ? "Saved ✓"
    : "Save Job"}
</button>
      </div>
    ))}
  </div>
</section>
<section className="jobs-section" id="applied-jobs">
  <h2>Applied Jobs ({appliedJobs.length})</h2>

  {appliedJobs.length === 0 && (
    <p>You haven't applied for any jobs yet.</p>
  )}

  <div className="jobs-container">
    {appliedJobs.map((job) => (
      <div className="job-card" key={job.id}>
        <h3>{job.title}</h3>
        <p>{job.company}</p>
        <p>{job.location}</p>
        <p>{job.salary}</p>
        <p>{job.type}</p>

        <button className="apply-btn" disabled>
          Applied ✓
        </button>
      </div>
    ))}
  </div>
</section>
<section className="about-section" id="about">
  <h2>About DevHire</h2>

  <p>
    DevHire is a job and internship discovery platform
    designed for freshers and aspiring developers.
  </p>

  <p>
    Our mission is to help students and job seekers
    discover career opportunities, save their favorite
    jobs, and apply easily.
  </p>
</section>
<footer className="footer">
  <h2>DevHire</h2>

  <p>Your Career Starts Here</p>

  <div className="footer-links">
    <a href="#home">Home</a>
    <a href="#jobs">Jobs</a>
    <a href="#internships">Internships</a>
    <a href="#about">About</a>
  </div>

  <hr />

  <p className="copyright">
    © 2026 DevHire. All Rights Reserved.
  </p>

  <p className="developer-name">
    Developed by Devendra
  </p>
</footer>
{showLogin && (
  <div className="modal-overlay">
    <div className="login-modal">

      <h2>
        {isRegister ? 'Create Account' : 'Welcome Back'}
      </h2>

      <p>
        {isRegister
          ? 'Register to start your career'
          : 'Login to your account'}
      </p>

   <form onSubmit={handleAuthSubmit}>

        {isRegister && (
          <>
            <label>Full Name</label>
            <input
  type="text"
  name="name"
  placeholder="Enter your name"
  required
/>
          </>
        )}

        <label>Email Address</label>
        <input
  type="email"
  name="email"
  placeholder="Enter your email"
  required
/>

        <label>Password</label>
        <input
  type="password"
  name="password"
  placeholder="Enter your password"
  required
/>

        <button type="submit" className="login-submit-btn">
          {isRegister ? 'Register' : 'Login'}
        </button>

      </form>

      <p>
        {isRegister
          ? 'Already have an account?'
          : "Don't have an account?"}

        <button
          className="switch-btn"
          onClick={() => setIsRegister(!isRegister)}
        >
          {isRegister ? 'Login' : 'Register'}
        </button>
      </p>

      <button
        className="close-btn"
        onClick={() => setShowLogin(false)}
      >
        Close
      </button>

    </div>
  </div>
)}
{selectedJob && (
  <div className="modal-overlay">
    <div className="job-modal">

      <h2>Job Details</h2>

      <h3>{selectedJob.title}</h3>

      <p>Company: {selectedJob.company}</p>

      <p>Location: {selectedJob.location}</p>

      <p>Salary: {selectedJob.salary}</p>

      <p>Type: {selectedJob.type}</p>
{isSubmitted ? (
  <div className="success-message">
    <h2>Application Successful!</h2>
    <p>Demo submission completed.</p>
  </div>
) : (
  <form
    className="application-form"
    onSubmit={handleSubmit}
  >
    <h3>Apply for this Job</h3>

    <label>Full Name</label>
    <input
      type="text"
      name="name"
      placeholder="Enter your name"
      required
    />

    <label>Email Address</label>
    <input
      type="email"
      name="email"
      placeholder="Enter your email"
      required
    />

    <label>Phone Number</label>
    <input
      type="tel"
      name="phone"
      placeholder="Enter your phone number"
      required
    />

    <label>Upload Resume</label>
    <input
      type="file"
      name="resume"
      accept=".pdf,.doc,.docx"
      required
    />

    <button
      type="submit"
      className="submit-btn"
    >
      Submit Application
    </button>
  </form>
)}


      <button
        className="close-btn"
        onClick={() => {
  setSelectedJob(null)
  setIsSubmitted(false)
}}
      >
        Close
      </button>

    </div>
  </div>
)}


    </div>
  )
}

export default App

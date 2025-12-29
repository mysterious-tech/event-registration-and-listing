const express = require("express");
const mongoose = require("mongoose");
const bodyParser = require("body-parser");
const multer = require("multer");
const path = require("path");
const Event = require("./models/Event");
const Registration = require("./models/Registration");

const app = express();

// 1. Image Storage Setup
const storage = multer.diskStorage({
  destination: "./public/uploads/",
  filename: (req, file, cb) => {
    cb(null, file.fieldname + "-" + Date.now() + path.extname(file.originalname));
  }
});
const upload = multer({ storage: storage });

// 2. Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));
app.set("view engine", "ejs");

// 3. Database Connection
mongoose.connect("mongodb://127.0.0.1:27017/eventDB")
  .then(() => console.log("MongoDB Connected Successfully"))
  .catch(err => console.log("DB Connection Error:", err));

// --- USER ROUTES ---

app.get("/", async (req, res) => {
  try {
    const events = await Event.find();
    res.render("user/home", { events });
  } catch (err) {
    res.status(500).send("Error loading events");
  }
});

app.get("/register/:id", async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    res.render("user/register", { event });
  } catch (err) {
    res.status(500).send("Event not found");
  }
});

app.post("/register", async (req, res) => {
  try {
    const registration = new Registration({
      name: req.body.name,
      email: req.body.email,
      eventId: req.body.eventId,
      eventTitle: req.body.eventTitle
    });
    await registration.save();
    
    res.send(`
      <div style="font-family: 'Poppins', sans-serif; text-align: center; padding: 100px 20px; background: #f8fafc; min-height: 100vh;">
        <div style="background: white; padding: 40px; border-radius: 20px; display: inline-block; box-shadow: 0 10px 25px rgba(0,0,0,0.05); max-width: 400px; width: 100%;">
            <div style="font-size: 50px; color: #22c55e; margin-bottom: 20px;">✔</div>
            <h1 style="color: #1e293b; margin-bottom: 10px; font-size: 24px;">Registration Done!</h1>
            <p style="color: #64748b; margin-bottom: 30px;">You have successfully registered for <br><b>${req.body.eventTitle}</b>.</p>
            <a href="/" style="background: #4f46e5; color: white; padding: 14px 25px; text-decoration: none; border-radius: 10px; font-weight: 600; display: inline-block; transition: 0.3s;">Back to Home</a>
        </div>
      </div>
    `);
  } catch (err) {
    res.status(500).send("Registration Failed. Please try again.");
  }
});

// --- ADMIN ROUTES ---

app.get("/admin", async (req, res) => {
  try {
    const events = await Event.find();
    res.render("admin/dashboard", { events });
  } catch (err) {
    res.status(500).send("Error loading dashboard");
  }
});

// ADD EVENT ROUTES
app.get("/admin/add", (req, res) => {
  res.render("admin/add-event");
});

app.post("/admin/add", upload.single("eventImage"), async (req, res) => {
  try {
    const newEvent = new Event({
      title: req.body.title,
      description: req.body.description,
      date: req.body.date,
      time: req.body.time,
      location: req.body.location,
      image: req.file ? req.file.filename : ""
    });
    await newEvent.save();
    res.redirect("/admin");
  } catch (err) {
    res.status(500).send("Error saving event");
  }
});

// EDIT EVENT ROUTES (Naya Edit Option Yahan Hai)
app.get("/admin/edit/:id", async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    res.render("admin/edit-event", { event });
  } catch (err) {
    res.status(500).send("Event not found");
  }
});

app.post("/admin/edit/:id", upload.single("eventImage"), async (req, res) => {
  try {
    const updateData = {
      title: req.body.title,
      description: req.body.description,
      date: req.body.date,
      time: req.body.time,
      location: req.body.location
    };
    
    // Agar user ne nayi image select ki hai toh wo update ho jayegi
    if (req.file) {
      updateData.image = req.file.filename;
    }

    await Event.findByIdAndUpdate(req.params.id, updateData);
    res.redirect("/admin");
  } catch (err) {
    res.status(500).send("Error updating event");
  }
});

app.get("/admin/registrations", async (req, res) => {
  try {
    const registrations = await Registration.find();
    res.render("admin/registrations", { registrations });
  } catch (err) {
    res.status(500).send("Error fetching registrations");
  }
});

app.post("/admin/delete-event/:id", async (req, res) => {
  try {
    await Event.findByIdAndDelete(req.params.id);
    res.redirect("/admin");
  } catch (err) {
    res.status(500).send("Error deleting event");
  }
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
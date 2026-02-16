require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const path = require('path');
const Product = require('./models/Product'); // Ensure this file exists in /models
const orderRoutes = require('./routes/orderRoutes');
const cron = require('node-cron');
const Order = require('./models/Order'); // We need this so the robot can access the DB

const app = express();

// --- MIDDLEWARE ---
app.use(express.json());
app.use(cors());



// --- MULTER CONFIGURATION (FILE UPLOADS) ---
// 1. Tell Cloudinary who you are using your .env secrets
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// 2. Tell Multer to send files to Cloudinary instead of a local folder
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'bikestore-products', // It will create this folder in your Cloudinary account
    allowedFormats: ['jpeg', 'png', 'jpg', 'webp'],
  },
});

const upload = multer({ storage: storage });

// --- DATABASE CONNECTION ---
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB Connected (Bike Store)"))
  .catch(err => console.log("❌ DB Error:", err));

// --- ROUTES ---

// 1. GET ALL PRODUCTS
app.get('/api/products', async (req, res) => {
  try {
    const products = await Product.find();
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. ADD NEW PRODUCT (POST)
app.post('/api/products', upload.single('image'), async (req, res) => {
  try {
    const { name, price, category, compatibility, description } = req.body;
    
    // Construct the full URL for the uploaded image
    // e.g., https://bikestore-api-tzvs.onrender.com/uploads/170988-image.jpg
    const imageUrl = req.file.path; // Cloudinary automatically puts the live secure URL right here!

    const newProduct = new Product({
      name,
      price,
      category,
      compatibility,
      description,
      image: imageUrl, 
      inStock: true
    });

    await newProduct.save();
    res.json(newProduct);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. UPDATE PRODUCT (PUT)
// Handles updating text fields AND optional image replacement
app.put('/api/products/:id', upload.single('image'), async (req, res) => {
  try {
    const { name, price, category, compatibility, description } = req.body;
    
    // Prepare the data object
    let updateData = { name, price, category, compatibility, description };

    // If a new file was uploaded, update the image URL
    if (req.file) {
      updateData.image = req.file.path;
    }

    // Update the product in the database
    const updatedProduct = await Product.findByIdAndUpdate(req.params.id, updateData, { new: true });
    res.json(updatedProduct);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. DELETE PRODUCT
app.delete('/api/products/:id', async (req, res) => {
  try {
    await Product.findByIdAndDelete(req.params.id);
    res.json({ message: 'Product deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. TOGGLE STOCK STATUS
app.put('/api/products/:id/toggle', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    product.inStock = !product.inStock; // Flip the boolean
    await product.save();
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET SINGLE PRODUCT BY ID
app.get('/api/products/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.use('/api/orders', orderRoutes);

// --- AUTOMATIC DATABASE CLEANUP (CRON JOB) ---
// This runs automatically every hour ('0 * * * *')
cron.schedule('0 * * * *', async () => {
  try {
    console.log("🤖 Running hourly check for abandoned orders...");
    
    // Calculate the exact time it was 24 hours ago
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    // Find and delete orders that are STILL 'Processing' AND older than 24 hours
    const result = await Order.deleteMany({
      status: 'Processing',
      createdAt: { $lt: twentyFourHoursAgo }
    });

    if (result.deletedCount > 0) {
      console.log(`🧹 Cleaned up ${result.deletedCount} abandoned orders from the database.`);
    }
  } catch (error) {
    console.error("❌ Error running cleanup job:", error);
  }
});

// --- START SERVER ---
const PORT = 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
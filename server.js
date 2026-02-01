require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const Product = require('./models/Product'); // Ensure this file exists in /models

const app = express();

// --- MIDDLEWARE ---
app.use(express.json());
app.use(cors());

// Serve images from the 'uploads' folder so the frontend can display them
app.use('/uploads', express.static('uploads'));

// --- MULTER CONFIGURATION (FILE UPLOADS) ---
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/'); // Files will be saved in 'backend/uploads'
  },
  filename: (req, file, cb) => {
    // Generate unique filename: timestamp-originalName.jpg
    cb(null, Date.now() + '-' + file.originalname);
  }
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
    // e.g., http://localhost:5000/uploads/170988-image.jpg
    const imageUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;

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
      updateData.image = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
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

// --- START SERVER ---
const PORT = 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
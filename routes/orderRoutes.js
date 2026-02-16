const express = require('express');
const router = express.Router();
const Order = require('../models/Order'); // Imports the Order model

// 1. CREATE A NEW ORDER (Silent Save)
router.post('/', async (req, res) => {
  try {
    const { customerDetails, orderItems, totalPrice } = req.body;

    const newOrder = new Order({
      customerDetails,
      orderItems,
      totalPrice,
      status: 'Processing' 
    });

    const savedOrder = await newOrder.save();
    res.status(201).json(savedOrder); 

  } catch (error) {
    console.error("Error creating order:", error);
    res.status(500).json({ message: "Failed to save the order to the database." });
  }
});

// 2. GET ALL ORDERS (For Admin Dashboard)
router.get('/', async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 }); 
    res.status(200).json(orders);
  } catch (error) {
    console.error("Error fetching orders:", error);
    res.status(500).json({ message: "Failed to fetch orders." });
  }
});

// 3. GET A SINGLE ORDER BY ID (For Order Tracking Page)
router.get('/:id', async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });
    
    res.status(200).json(order);
  } catch (error) {
    console.error("Error fetching single order:", error);
    res.status(500).json({ message: "Failed to fetch order details." });
  }
});

// 4. UPDATE ORDER STATUS (For Admin)
router.put('/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const updatedOrder = await Order.findByIdAndUpdate(
      req.params.id,
      { status: status },
      { new: true } 
    );
    res.status(200).json(updatedOrder);
  } catch (error) {
    console.error("Error updating status:", error);
    res.status(500).json({ message: "Failed to update order status." });
  }
});

module.exports = router;
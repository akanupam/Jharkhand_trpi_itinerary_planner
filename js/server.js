import express from "express";
import Razorpay from "razorpay";
import bodyParser from "body-parser";

const app = express();
app.use(bodyParser.json());

// Razorpay keys (from dashboard)
const razorpay = new Razorpay({
    key_id: "YOUR_KEY_ID",
    key_secret: "YOUR_KEY_SECRET"
});

// Verify Payment Endpoint
app.post("/verify-payment", async (req, res) => {
    try {
        const { payment_id, amount, trees } = req.body;
        
        // Fetch details from Razorpay API to confirm
        const payment = await razorpay.payments.fetch(payment_id);

        if (payment && payment.status === "captured") {
            console.log(`✅ Verified: ₹${amount / 100}, ${trees} trees contributed`);
            
            // ✅ Instead of saving to DB/JSON, just respond success
            return res.json({
                success: true,
                message: `Payment verified. Thank you for planting ${trees} trees!`
            });
        } else {
            return res.status(400).json({
                success: false,
                message: "Payment not captured"
            });
        }
    } catch (err) {
        console.error("❌ Verification error:", err.message);
        res.status(500).json({ success: false, message: "Verification failed" });
    }
});

// Run server
app.listen(5000, () =>
    console.log("🌍 Razorpay backend running on http://localhost:5000")
);
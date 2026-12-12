export default function handler(req, res) {
    res.status(200).json({
        status: 'UP',
        message: 'Node.js is running',
        nodeVersion: process.version
    });
}
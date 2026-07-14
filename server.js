const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const { exec } = require('child_process'); // Otomatik tarayıcı açmak için eklenen modül

const app = express();
app.use(cors());
app.use(express.json());

// index.html dosyasını doğrudan localhost:3000 adresinde göstermek için
app.use(express.static(__dirname));

// Veritabanı Havuzu
const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '', // Kendi şifreni buraya tekrar yazmayı unutma
    database: 'eticaret', 
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// 1. VİTRİN ENDPOINT'İ
app.get('/api/products', async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT p.title, p.slug, p.description, p.image_url, p.click_count 
            FROM products p 
            WHERE p.is_active = 1 
            ORDER BY p.created_at DESC
        `);
        res.json({ success: true, data: rows });
    } catch (error) {
        console.error("Veritabanı hatası:", error);
        res.status(500).json({ success: false, message: "Ürünler çekilemedi." });
    }
});

// 2. YÖNLENDİRME (AFFILIATE) ENDPOINT'İ
app.get('/go/:slug', async (req, res) => {
    try {
        const { slug } = req.params;
        
        const [product] = await pool.query('SELECT id, affiliate_url FROM products WHERE slug = ?', [slug]);
        
        if (product.length > 0) {
            const { id, affiliate_url } = product[0];
            pool.query('UPDATE products SET click_count = click_count + 1 WHERE id = ?', [id]);
            res.redirect(affiliate_url);
        } else {
            res.status(404).send('Ürün bulunamadı veya kaldırılmış.');
        }
    } catch (error) {
        console.error("Yönlendirme hatası:", error);
        res.status(500).send('Sunucu hatası.');
    }
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Affiliate API http://localhost:${PORT} adresinde çalışıyor.`);
    
    // Windows üzerinde varsayılan tarayıcıyı otomatik açan komut
    exec(`start http://localhost:${PORT}`);
});
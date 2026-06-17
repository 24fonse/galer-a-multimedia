const express    = require('express');
const mongoose   = require('mongoose');
const cloudinary = require('cloudinary').v2;
const multer     = require('multer');
require('dotenv').config();

const Multimedia = require('./models/Multimedia');

const app  = express();
const PORT = 3000;

// ── Configuración de Cloudinary ──────────────────────────────────────────────
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// ── Middlewares ──────────────────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// ── Conexión a MongoDB Atlas ─────────────────────────────────────────────────
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('✅ Conectado a MongoDB Atlas'))
  .catch(err => console.error('❌ Error:', err));

// ── Multer en memoria ────────────────────────────────────────────────────────
const upload = multer({ storage: multer.memoryStorage() });

// Función para subir buffer a Cloudinary
function subirACloudinary(buffer, options) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) reject(error);
      else resolve(result);
    });
    stream.end(buffer);
  });
}

// ════════════════════════════════════════════════════════════════════════════
//  CRUD
// ════════════════════════════════════════════════════════════════════════════

// CREATE
app.post('/api/multimedia',
  upload.fields([{ name: 'imagen' }, { name: 'audio' }]),
  async (req, res) => {
    try {
      const imagenResult = await subirACloudinary(
        req.files['imagen'][0].buffer,
        { folder: 'galeria/imagenes', resource_type: 'image' }
      );
      const audioResult = await subirACloudinary(
        req.files['audio'][0].buffer,
        { folder: 'galeria/audios', resource_type: 'video' }
      );
      const tagsArray = req.body.tags
        ? req.body.tags.split(',').map(t => t.trim())
        : [];
      const nuevo = new Multimedia({
        titulo:      req.body.titulo,
        descripcion: req.body.descripcion,
        imagenUrl:   imagenResult.secure_url,
        audioUrl:    audioResult.secure_url,
        tags:        tagsArray,
      });
      await nuevo.save();
      res.redirect('/');
    } catch (err) {
      console.error('Error al subir:', err);
      res.status(500).json({ error: err.message });
    }
  }
);

// READ
app.get('/api/multimedia', async (req, res) => {
  try {
    const elementos = await Multimedia.find().sort({ fechaCreacion: -1 });
    res.json(elementos);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// UPDATE
app.put('/api/multimedia/:id',
  upload.fields([{ name: 'imagen' }, { name: 'audio' }]),
  async (req, res) => {
    try {
      const tagsArray = req.body.tags
        ? req.body.tags.split(',').map(t => t.trim())
        : [];

      const cambios = {
        titulo:      req.body.titulo,
        descripcion: req.body.descripcion,
        tags:        tagsArray
      };

      if (req.files && req.files['imagen']) {
        const imagenResult = await subirACloudinary(
          req.files['imagen'][0].buffer,
          { folder: 'galeria/imagenes', resource_type: 'image' }
        );
        cambios.imagenUrl = imagenResult.secure_url;
      }

      if (req.files && req.files['audio']) {
        const audioResult = await subirACloudinary(
          req.files['audio'][0].buffer,
          { folder: 'galeria/audios', resource_type: 'video' }
        );
        cambios.audioUrl = audioResult.secure_url;
      }

      const actualizado = await Multimedia.findByIdAndUpdate(
        req.params.id,
        cambios,
        { new: true }
      );
      res.json(actualizado);
    } catch (err) {
      console.error('Error en UPDATE:', err);
      res.status(500).json({ error: err.message });
    }
  }
);

// DELETE
app.delete('/api/multimedia/:id', async (req, res) => {
  try {
    await Multimedia.findByIdAndDelete(req.params.id);
    res.json({ mensaje: 'Elemento eliminado correctamente' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Iniciar servidor ─────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
});
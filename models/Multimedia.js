const mongoose = require('mongoose');

// Definición del esquema NoSQL para nuestra galería multimedia
const ElementoMultimediaSchema = new mongoose.Schema({
  titulo:       { type: String, required: true },  // Obligatorio
  descripcion:  String,                             // Opcional
  imagenUrl:    { type: String, required: true },   // URL de la imagen guardada
  audioUrl:     { type: String, required: true },   // URL del audio guardado
  tags:         [String],                           // Array de etiquetas
  fechaCreacion:{ type: Date, default: Date.now }   // Se asigna automáticamente
});

// Exportamos el modelo para usarlo en el servidor
module.exports = mongoose.model('Multimedia', ElementoMultimediaSchema);
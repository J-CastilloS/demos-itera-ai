const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 8000;

// Servir archivos estáticos desde la carpeta public
app.use(express.static('public'));

// Ruta principal
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`SkillPath AI running on http://localhost:${PORT}`);
  console.log(`Press Ctrl+C to stop the server`);
});

const express = require("express");
const cors = require("cors");
const { v4: uuidv4 } = require("uuid");
const db = require("./db");

const app = express();
app.use(cors());
app.use(express.json());

let captchas = {};

// ================= CAPTCHA =================
app.get("/api/captcha", (req, res) => {
  const num1 = Math.floor(Math.random() * 10);
  const num2 = Math.floor(Math.random() * 10);
  const respuesta = num1 + num2;

  const captchaId = uuidv4();
  captchas[captchaId] = respuesta;

  res.json({
    captchaId,
    pregunta: `¿Cuánto es ${num1} + ${num2}?`
  });
});

// ================= REGISTRO =================
app.post("/api/register", (req, res) => {
  const {
    username,
    email,
    password,
    confirmPassword,
    captchaId,
    captchaRespuesta
  } = req.body;

  // Validaciones
  if (!username || username.length < 3) {
    return res.status(400).json({ mensaje: "Username inválido." });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ mensaje: "Email inválido." });
  }

  const passwordRegex = /^(?=.*[A-Z])(?=.*\d).{8,}$/;
  if (!passwordRegex.test(password)) {
    return res.status(400).json({
      mensaje:
        "La contraseña debe tener mínimo 8 caracteres, una mayúscula y un número."
    });
  }

  if (password !== confirmPassword) {
    return res.status(400).json({
      mensaje: "Las contraseñas no coinciden."
    });
  }

  if (!captchas[captchaId] ||
      parseInt(captchaRespuesta) !== captchas[captchaId]) {
    return res.status(400).json({
      mensaje: "Captcha incorrecto."
    });
  }

  delete captchas[captchaId];

  // ================= VERIFICAR EMAIL ÚNICO EN MYSQL =================
  db.query(
    "SELECT * FROM usuarios WHERE email = ?",
    [email],
    (err, results) => {
      if (err) {
        return res.status(500).json({ mensaje: "Error servidor." });
      }

      if (results.length > 0) {
        return res.status(400).json({
          mensaje: "El email ya está registrado."
        });
      }

      // Insertar usuario
      db.query(
        "INSERT INTO usuarios (username, email, password) VALUES (?, ?, ?)",
        [username, email, password],
        (err) => {
          if (err) {
            return res.status(500).json({
              mensaje: "Error al registrar usuario."
            });
          }

          res.json({
            mensaje: "Usuario registrado correctamente."
          });
        }
      );
    }
  );
});

app.listen(3000, () => {
  console.log("Servidor corriendo en http://localhost:3000");
});
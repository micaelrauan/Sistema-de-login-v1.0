// MODULOS IMPORTS
import express from "express";
import mysql from "mysql2";
import dotenv from "dotenv";
import path from "path";

import { fileURLToPath } from "url";

// CONFIGURAÇÃO DE CAMINHO (PATH)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// CARREGAR VARIÁVEIS DE AMBIENTE
dotenv.config();

// CONFIGURAÇÕES DO EXPRESS
const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// SERVIR ARQUIVOS ESTÁTICOS
app.use(express.static(path.join(__dirname, "APP")));

// CONEXÃO COM O MYSQL
const connection = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

connection.connect((err) => {
  if (err) {
    console.error("Erro ao conectar ao banco de dados:", err);
    process.exit(1);
  }
  console.log("Conexão estabelecida com o banco de dados.");
});

// ROTA PRINCIPAL
app.get("/", (req, res) => {
  const filePath = path.join(__dirname, "APP", "login.html");
  res.sendFile(filePath, (err) => {
    if (err) {
      console.error("Erro ao enviar o arquivo:", err);
      res.status(500).send("Erro ao carregar a página.");
    }
  });
});

// ROTA DE CADASTRO
app.post("/register", (req, res) => {
  const { name, email, password, password2 } = req.body;

  if (password !== password2) {
    return res.status(400).send("As senhas não coincidem!");
  }

  const sql = "INSERT INTO users (name, email, password) VALUES (?, ?, ?)";
  const values = [name, email, password];

  connection.query(sql, values, (err, results) => {
    if (err) {
      console.error("Erro ao inserir dados no banco de dados:", err);

      if (err.code === "ER_DUP_ENTRY") {
        return res.status(409).send("Este e-mail já está registado.");
      }

      return res.status(500).send("Erro ao processar o cadastro.");
    }

    console.log("Usuário inserido com sucesso:", results.insertId);
    res.redirect("/");
  });
});

// ROTA DE LOGIN
app.post("/login", (req, res) => {
  const { email, password } = req.body;

  const sql = "SELECT * FROM users WHERE email = ?";
  const values = [email];

  connection.query(sql, values, (err, results) => {
    if (err) {
      console.error("Erro na consulta de login:", err);
      return res.status(500).send("Erro interno do servidor.");
    }

    if (results.length === 0) {
      return res.status(401).send("Email ou senha incorretos.");
    }

    const user = results[0];

    if (user.password !== password) {
      return res.status(401).send("Email ou senha incorretos.");
    }

    res.redirect("/dashboard.html");
  });
});

// INÍCIO DO SERVIDOR
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor rodando na porta ${PORT}`));

-- Database and schema for Scan Document System
-- Create database (run as root or admin user)
CREATE DATABASE IF NOT EXISTS `scan_db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `scan_db`;

-- Users table
CREATE TABLE IF NOT EXISTS `usuarios` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `username` VARCHAR(50) NOT NULL UNIQUE,
  `email` VARCHAR(100) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL,
  `role` ENUM('admin','usuario') NOT NULL DEFAULT 'usuario',
  `ativo` TINYINT(1) NOT NULL DEFAULT 1,
  `criado_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `atualizado_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Documents table
CREATE TABLE IF NOT EXISTS `documentos` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `nome` VARCHAR(255) NOT NULL,
  `protocolo` VARCHAR(100) NOT NULL UNIQUE,
  `data_entrada` DATE NOT NULL,
  `interessados` TEXT,
  `assunto` TEXT NOT NULL,
  `municipio` VARCHAR(100) NOT NULL,
  `uploaded_by` VARCHAR(100),
  `arquivo_pdf` VARCHAR(500),
  `arquivo_blob` LONGBLOB,
  `texto_extraido` LONGTEXT,
  `tamanho_arquivo` INT,
  `criado_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `atualizado_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Optional audits table (useful if you want DB-stored audit records instead of JSONL)
CREATE TABLE IF NOT EXISTS `audits` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `timestamp` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `level` VARCHAR(20),
  `event` VARCHAR(120),
  `user` VARCHAR(100),
  `documento_id` INT,
  `message` TEXT,
  `details` LONGTEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

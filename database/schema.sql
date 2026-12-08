CREATE DATABASE IF NOT EXISTS gomdon_chiabill
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE gomdon_chiabill;

CREATE TABLE IF NOT EXISTS order_sessions (
  id CHAR(36) NOT NULL,
  code VARCHAR(12) NOT NULL,
  title VARCHAR(150) NOT NULL,
  shop_name VARCHAR(150) NOT NULL,
  host_name VARCHAR(100) NOT NULL,
  host_token VARCHAR(64) NOT NULL,
  bank_bin VARCHAR(20) NULL,
  bank_account VARCHAR(50) NULL,
  status ENUM('OPEN', 'LOCKED', 'COMPLETED') NOT NULL DEFAULT 'OPEN',
  shipping_fee DECIMAL(12, 0) NOT NULL DEFAULT 0,
  discount_amount DECIMAL(12, 0) NOT NULL DEFAULT 0,
  split_method ENUM('EQUAL', 'PROPORTIONAL') NOT NULL DEFAULT 'EQUAL',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_order_sessions_code (code)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS order_items (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  session_id CHAR(36) NOT NULL,
  participant_name VARCHAR(100) NOT NULL,
  item_name VARCHAR(200) NOT NULL,
  note VARCHAR(255) NULL,
  unit_price DECIMAL(12, 0) NOT NULL,
  quantity INT UNSIGNED NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_order_items_session (session_id),
  CONSTRAINT fk_order_items_session
    FOREIGN KEY (session_id) REFERENCES order_sessions(id)
    ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS session_payments (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  session_id CHAR(36) NOT NULL,
  participant_name VARCHAR(100) NOT NULL,
  subtotal DECIMAL(12, 0) NOT NULL,
  share_fee DECIMAL(12, 0) NOT NULL DEFAULT 0,
  share_discount DECIMAL(12, 0) NOT NULL DEFAULT 0,
  final_amount DECIMAL(12, 0) NOT NULL,
  is_paid TINYINT(1) NOT NULL DEFAULT 0,
  paid_at TIMESTAMP NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_session_participant (session_id, participant_name),
  CONSTRAINT fk_session_payments_session
    FOREIGN KEY (session_id) REFERENCES order_sessions(id)
    ON DELETE CASCADE
) ENGINE=InnoDB;

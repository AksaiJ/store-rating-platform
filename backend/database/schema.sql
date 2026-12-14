-- Store Rating Platform Database Schema (MySQL 8.0+)
-- Follows 3NF normalization, referential integrity, and domain-level CHECK constraints.

CREATE DATABASE IF NOT EXISTS `store_rating_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `store_rating_db`;

CREATE TABLE IF NOT EXISTS `users` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(60) NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `address` VARCHAR(400) NOT NULL,
  `role` ENUM('SYSTEM_ADMIN', 'NORMAL_USER', 'STORE_OWNER') NOT NULL DEFAULT 'NORMAL_USER',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`),
  INDEX `idx_users_name` (`name`),
  INDEX `idx_users_role` (`role`),
  INDEX `idx_users_address` (`address`(100)),
  CONSTRAINT `chk_users_name_length` CHECK (CHAR_LENGTH(`name`) BETWEEN 20 AND 60),
  CONSTRAINT `chk_users_address_length` CHECK (CHAR_LENGTH(`address`) BETWEEN 1 AND 400)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `stores` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(60) NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `address` VARCHAR(400) NOT NULL,
  `owner_id` BIGINT UNSIGNED NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_stores_email` (`email`),
  INDEX `idx_stores_name` (`name`),
  INDEX `idx_stores_owner_id` (`owner_id`),
  INDEX `idx_stores_address` (`address`(100)),
  CONSTRAINT `fk_stores_owner`
    FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE,
  CONSTRAINT `chk_stores_name_length` CHECK (CHAR_LENGTH(`name`) BETWEEN 20 AND 60),
  CONSTRAINT `chk_stores_address_length` CHECK (CHAR_LENGTH(`address`) BETWEEN 1 AND 400)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ratings` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `store_id` BIGINT UNSIGNED NOT NULL,
  `rating` TINYINT UNSIGNED NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_ratings_user_store` (`user_id`, `store_id`),
  INDEX `idx_ratings_store_id` (`store_id`),
  INDEX `idx_ratings_user_id` (`user_id`),
  INDEX `idx_ratings_rating` (`rating`),
  CONSTRAINT `fk_ratings_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_ratings_store`
    FOREIGN KEY (`store_id`) REFERENCES `stores` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `chk_ratings_range` CHECK (`rating` BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

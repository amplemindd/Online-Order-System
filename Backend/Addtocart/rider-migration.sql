-- Rider feature migration for the TaazaMandi / GreenBee backend.
-- Safe to run against a database where these rider tables already exist:
-- CREATE TABLE IF NOT EXISTS leaves existing tables and their data untouched.
-- Review and take a fresh database backup before executing on any live database.

-- The inspected Railway users.role column is already VARCHAR(20), so no
-- alteration to the existing users table is necessary. Rider accounts use role='rider'.

CREATE TABLE IF NOT EXISTS `rider_profiles` (
  `user_id` INT NOT NULL,
  `status` ENUM('available','on_delivery','offline') NOT NULL DEFAULT 'offline',
  `vehicle_type` VARCHAR(80) DEFAULT NULL,
  `license_number` VARCHAR(40) DEFAULT NULL,
  `last_seen_at` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  CONSTRAINT `fk_rider_profiles_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `rider_orders` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `rider_id` INT NOT NULL,
  `order_id` INT NOT NULL,
  `status` VARCHAR(30) NOT NULL DEFAULT 'assigned',
  `assigned_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `accepted_at` TIMESTAMP NULL DEFAULT NULL,
  `picked_up_at` TIMESTAMP NULL DEFAULT NULL,
  `delivered_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_rider_orders_rider_status` (`rider_id`,`status`),
  KEY `idx_rider_orders_order` (`order_id`),
  KEY `idx_rider_orders_delivered` (`rider_id`,`delivered_at`),
  CONSTRAINT `fk_rider_orders_order`
    FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_rider_orders_rider`
    FOREIGN KEY (`rider_id`) REFERENCES `rider_profiles` (`user_id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `rider_locations` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `rider_id` INT NOT NULL,
  `latitude` DECIMAL(10,7) NOT NULL,
  `longitude` DECIMAL(10,7) NOT NULL,
  `accuracy` DECIMAL(8,2) DEFAULT NULL,
  `recorded_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_rider_locations_latest` (`rider_id`,`recorded_at`),
  CONSTRAINT `fk_rider_locations_user`
    FOREIGN KEY (`rider_id`) REFERENCES `rider_profiles` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `rider_activities` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `rider_id` INT NOT NULL,
  `order_id` INT DEFAULT NULL,
  `event_type` VARCHAR(40) NOT NULL,
  `description` VARCHAR(500) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_rider_activities_history` (`rider_id`,`created_at`),
  KEY `idx_rider_activities_order` (`order_id`),
  CONSTRAINT `fk_rider_activities_order`
    FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_rider_activities_user`
    FOREIGN KEY (`rider_id`) REFERENCES `rider_profiles` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

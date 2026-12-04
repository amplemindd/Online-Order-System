-- Rider push notification and notification history migration.

CREATE TABLE IF NOT EXISTS rider_fcm_tokens (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    rider_id INT NOT NULL,
    fcm_token VARCHAR(512) NOT NULL,
    platform VARCHAR(20) NOT NULL DEFAULT 'android',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_rider_fcm_token (fcm_token),
    KEY idx_rider_fcm_tokens_rider (rider_id),
    CONSTRAINT fk_rider_fcm_tokens_profile
        FOREIGN KEY (rider_id)
        REFERENCES rider_profiles(user_id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS rider_notifications (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    rider_id INT NOT NULL,
    order_id INT DEFAULT NULL,
    type VARCHAR(40) NOT NULL,
    title VARCHAR(150) NOT NULL,
    body VARCHAR(500) NOT NULL,
    is_read TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    read_at TIMESTAMP NULL DEFAULT NULL,
    PRIMARY KEY (id),
    KEY idx_rider_notifications_history (rider_id, created_at),
    KEY idx_rider_notifications_unread (rider_id, is_read),
    CONSTRAINT fk_rider_notifications_profile
        FOREIGN KEY (rider_id)
        REFERENCES rider_profiles(user_id)
        ON DELETE CASCADE,
    CONSTRAINT fk_rider_notifications_order
        FOREIGN KEY (order_id)
        REFERENCES orders(id)
        ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS rider_order_rejections (
    rider_id INT NOT NULL,
    order_id INT NOT NULL,
    rejected_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (rider_id, order_id),
    CONSTRAINT fk_rider_rejections_profile
        FOREIGN KEY (rider_id)
        REFERENCES rider_profiles(user_id)
        ON DELETE CASCADE,
    CONSTRAINT fk_rider_rejections_order
        FOREIGN KEY (order_id)
        REFERENCES orders(id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
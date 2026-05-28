-- ============================================================
-- Mahidol University Graduate Student Profile System
-- Database: mahidol_student_profile
-- ============================================================

CREATE DATABASE IF NOT EXISTS mahidol_student_profile
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE mahidol_student_profile;

-- ============================================================
-- Reference Tables
-- ============================================================

CREATE TABLE IF NOT EXISTS ref_curricula (
  code        VARCHAR(10)  NOT NULL,
  name_th     VARCHAR(100) NOT NULL,
  PRIMARY KEY (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ref_genders (
  code        VARCHAR(1)   NOT NULL,
  label       VARCHAR(20)  NOT NULL,
  PRIMARY KEY (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ref_titles (
  title       VARCHAR(20)  NOT NULL,
  PRIMARY KEY (title)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ref_curriculum_types (
  type_name   VARCHAR(50)  NOT NULL,
  PRIMARY KEY (type_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Core Tables
-- ============================================================

CREATE TABLE IF NOT EXISTS students (
  id                VARCHAR(7)   NOT NULL,
  title             VARCHAR(20)  NOT NULL,
  first_name_th     VARCHAR(100) NOT NULL,
  middle_name_th    VARCHAR(100) DEFAULT NULL,
  last_name_th      VARCHAR(100) NOT NULL,
  first_name_en     VARCHAR(100) NOT NULL,
  middle_name_en    VARCHAR(100) DEFAULT NULL,
  last_name_en      VARCHAR(100) NOT NULL,
  gender            VARCHAR(1)   NOT NULL,
  curriculum_code   VARCHAR(10)  NOT NULL,
  curriculum_type   VARCHAR(50)  NOT NULL,
  mu_email          VARCHAR(200) DEFAULT NULL,
  non_mu_email      VARCHAR(200) DEFAULT NULL,
  student_status    VARCHAR(50)  NOT NULL DEFAULT 'Active',
  graduation_date   DATE         DEFAULT NULL,
  last_semester     VARCHAR(20)  DEFAULT NULL,
  created_at        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_student_curriculum FOREIGN KEY (curriculum_code) REFERENCES ref_curricula(code),
  CONSTRAINT fk_student_gender     FOREIGN KEY (gender)          REFERENCES ref_genders(code),
  CONSTRAINT fk_student_title      FOREIGN KEY (title)           REFERENCES ref_titles(title),
  CONSTRAINT fk_student_curr_type  FOREIGN KEY (curriculum_type) REFERENCES ref_curriculum_types(type_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS theses (
  student_id      VARCHAR(7)   NOT NULL,
  thesis_title    TEXT         DEFAULT NULL,
  thesis_type     VARCHAR(100) DEFAULT NULL,
  primary_advisor VARCHAR(200) DEFAULT NULL,
  co_advisor      VARCHAR(200) DEFAULT NULL,
  order_number    VARCHAR(50)  DEFAULT NULL,
  order_date      DATE         DEFAULT NULL,
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (student_id),
  CONSTRAINT fk_thesis_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS thesis_exams (
  student_id        VARCHAR(7)   NOT NULL,
  order_number      VARCHAR(50)  DEFAULT NULL,
  order_date        DATE         DEFAULT NULL,
  proposal_date     DATE         DEFAULT NULL,
  defense_date      DATE         DEFAULT NULL,
  committee_members JSON         DEFAULT NULL,
  exam_result       VARCHAR(50)  DEFAULT NULL,
  created_at        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (student_id),
  CONSTRAINT fk_exam_thesis FOREIGN KEY (student_id) REFERENCES theses(student_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS system_logs (
  id            INT          NOT NULL AUTO_INCREMENT,
  user_id       VARCHAR(50)  NOT NULL,
  username      VARCHAR(100) NOT NULL,
  role          VARCHAR(20)  NOT NULL,
  action_type   VARCHAR(20)  NOT NULL COMMENT 'INSERT | UPDATE | DELETE | LOGIN',
  target_table  VARCHAR(50)  NOT NULL,
  target_id     VARCHAR(50)  NOT NULL,
  payload       JSON         NOT NULL COMMENT '{"before":{...},"after":{...}}',
  timestamp     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_target_table (target_table),
  INDEX idx_action_type  (action_type),
  INDEX idx_timestamp    (timestamp)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Reference Data Initialization
-- ============================================================

INSERT IGNORE INTO ref_curricula (code, name_th) VALUES
  ('ITCSD', 'วิทยาการคอมพิวเตอร์และข้อมูล'),
  ('ITCSM', 'วิทยาการคอมพิวเตอร์และการจัดการ'),
  ('ITCYM', 'คอมพิวเตอร์และเทคโนโลยีสื่อ'),
  ('ITGTM', 'การจัดการเทคโนโลยีสารสนเทศ');

INSERT IGNORE INTO ref_genders (code, label) VALUES
  ('M', 'ชาย'),
  ('F', 'หญิง');

INSERT IGNORE INTO ref_titles (title) VALUES
  ('นาย'),
  ('นาง'),
  ('นางสาว');

INSERT IGNORE INTO ref_curriculum_types (type_name) VALUES
  ('ภาคปกติ'),
  ('ภาคพิเศษ');

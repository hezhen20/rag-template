CREATE DATABASE IF NOT EXISTS docmind DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE docmind;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS kb_chunk;
DROP TABLE IF EXISTS kb_knowledge_base;
DROP TABLE IF EXISTS mcp_tool_registry;
DROP TABLE IF EXISTS qa_conversation;
DROP TABLE IF EXISTS qa_message;
DROP TABLE IF EXISTS sys_ai_config;
DROP TABLE IF EXISTS sys_user;

CREATE TABLE sys_user (
  id BIGINT NOT NULL AUTO_INCREMENT,
  username VARCHAR(50) NOT NULL COMMENT '用户名',
  password VARCHAR(255) NOT NULL COMMENT 'BCrypt 加密后的密码',
  nickname VARCHAR(100) NULL COMMENT '昵称',
  phone VARCHAR(32) NULL COMMENT '手机号',
  avatar VARCHAR(500) NULL COMMENT '头像地址',
  role VARCHAR(20) NOT NULL DEFAULT 'user' COMMENT '角色：admin/user',
  preference JSON NULL COMMENT '用户偏好',
  status TINYINT NOT NULL DEFAULT 1 COMMENT '状态：0 禁用，1 正常',
  last_login DATETIME NULL COMMENT '最后登录时间',
  create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted TINYINT NOT NULL DEFAULT 0 COMMENT '逻辑删除：0 正常，1 删除',
  PRIMARY KEY (id),
  UNIQUE KEY uk_username (username),
  KEY idx_phone (phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='系统用户表';

CREATE TABLE sys_ai_config (
  id BIGINT NOT NULL AUTO_INCREMENT,
  config_key VARCHAR(64) NOT NULL COMMENT '配置键',
  config_value VARCHAR(512) NOT NULL COMMENT '配置值',
  value_type VARCHAR(16) NOT NULL DEFAULT 'string' COMMENT '值类型',
  group_name VARCHAR(32) NOT NULL COMMENT '分组',
  label VARCHAR(64) NOT NULL COMMENT '显示名称',
  description VARCHAR(256) NULL COMMENT '说明',
  default_value VARCHAR(512) NOT NULL COMMENT '默认值',
  min_value VARCHAR(64) NULL COMMENT '最小值',
  max_value VARCHAR(64) NULL COMMENT '最大值',
  create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uk_config_key (config_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='AI 参数配置表';

CREATE TABLE kb_knowledge_base (
  id BIGINT NOT NULL AUTO_INCREMENT,
  name VARCHAR(200) NOT NULL COMMENT '知识库文档名称',
  category VARCHAR(50) NULL COMMENT '分类',
  description TEXT NULL COMMENT '描述',
  file_url VARCHAR(500) NULL COMMENT '原始文件存储地址',
  file_type VARCHAR(10) NULL COMMENT '文件类型',
  file_size BIGINT NULL COMMENT '文件大小',
  chunk_count INT NOT NULL DEFAULT 0 COMMENT '切片数量',
  status VARCHAR(20) NOT NULL DEFAULT 'uploading' COMMENT '状态',
  error_msg TEXT NULL COMMENT '错误信息',
  user_id BIGINT NOT NULL COMMENT '创建用户 ID',
  create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted TINYINT NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_user_id (user_id),
  KEY idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='知识库文档表';

CREATE TABLE kb_chunk (
  id BIGINT NOT NULL AUTO_INCREMENT,
  kb_id BIGINT NOT NULL COMMENT '所属知识库 ID',
  content TEXT NOT NULL COMMENT '切片文本内容',
  chunk_index INT NULL COMMENT '切片顺序',
  metadata JSON NULL COMMENT '元数据',
  vector_id VARCHAR(100) NULL COMMENT '向量 ID',
  create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_kb_id (kb_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='知识切片表';

CREATE TABLE mcp_tool_registry (
  id BIGINT NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL COMMENT '工具名称',
  description TEXT NULL COMMENT '工具说明',
  mode VARCHAR(20) NOT NULL DEFAULT 'embedded' COMMENT '模式',
  call_count BIGINT NOT NULL DEFAULT 0 COMMENT '调用次数',
  avg_latency_ms INT NOT NULL DEFAULT 0 COMMENT '平均延迟',
  status VARCHAR(20) NOT NULL DEFAULT 'active' COMMENT '状态',
  create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='MCP 工具注册表';

CREATE TABLE qa_conversation (
  id BIGINT NOT NULL AUTO_INCREMENT,
  user_id BIGINT NOT NULL COMMENT '用户 ID',
  title VARCHAR(200) NULL COMMENT '会话标题',
  kb_ids JSON NULL COMMENT '关联知识库 ID 列表',
  message_count INT NOT NULL DEFAULT 0 COMMENT '消息数量',
  last_active DATETIME NULL COMMENT '最后活跃时间',
  create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted TINYINT NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_user_id (user_id),
  KEY idx_last_active (last_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='问答会话表';

CREATE TABLE qa_message (
  id BIGINT NOT NULL AUTO_INCREMENT,
  conversation_id BIGINT NOT NULL COMMENT '会话 ID',
  role VARCHAR(20) NOT NULL COMMENT '角色：user/assistant',
  content LONGTEXT NOT NULL COMMENT '消息内容',
  sources JSON NULL COMMENT '引用来源',
  agent_trace JSON NULL COMMENT 'Agent 推理记录',
  mcp_calls JSON NULL COMMENT 'MCP 调用记录',
  reflection_log JSON NULL COMMENT '反思日志',
  feedback TINYINT NOT NULL DEFAULT 0 COMMENT '反馈',
  tokens_used INT NULL COMMENT 'Token 用量',
  response_time INT NULL COMMENT '响应时间',
  create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_conversation_id (conversation_id),
  KEY idx_create_time (create_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='问答消息表';

SET FOREIGN_KEY_CHECKS = 1;

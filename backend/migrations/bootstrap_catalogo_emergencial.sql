-- Bootstrap de emergencia para um banco NOVO e VAZIO.
-- Reconstrucao minima do catalogo a partir dos models do backend.
-- Nao substitui o dump original: nao contem dados, usuarios, vendas ou orcamentos.
-- Execute somente em uma instancia com InnoDB disponivel.
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS tipos_produtos (
  id_empresa INT NOT NULL, id_tipo_produto INT NOT NULL AUTO_INCREMENT,
  tipo_produto VARCHAR(255) NOT NULL, descricao TEXT NULL, habilitado CHAR(1) NOT NULL DEFAULT 'S',
  PRIMARY KEY (id_tipo_produto), KEY idx_tipo_empresa (id_empresa, habilitado)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS produtos (
  id_empresa INT NOT NULL, id_produto INT NOT NULL AUTO_INCREMENT,
  id_tipo_produto INT NOT NULL DEFAULT 0, produto VARCHAR(255) NOT NULL,
  descricao LONGTEXT NULL, codigo VARCHAR(50) NOT NULL,
  id_tipo_gravacao_padrao INT NULL, altura VARCHAR(20) NULL, largura VARCHAR(20) NULL,
  profundidade VARCHAR(20) NULL, peso VARCHAR(20) NULL,
  caixa1 VARCHAR(20) NULL, caixa2 VARCHAR(20) NULL, caixa3 VARCHAR(20) NULL,
  caixa4 VARCHAR(20) NULL, caixa5 VARCHAR(20) NULL, ncm VARCHAR(20) NULL,
  imagem TEXT NULL, data_inclusao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  data_inicial DATE NULL, data_final DATE NULL, data_modificacao DATETIME NULL,
  obs LONGTEXT NULL, site CHAR(1) NOT NULL DEFAULT 'N',
  sugerir_sempre CHAR(1) NOT NULL DEFAULT 'N', lancamento CHAR(1) NOT NULL DEFAULT 'N',
  promocao CHAR(1) NOT NULL DEFAULT 'N', premium CHAR(1) NOT NULL DEFAULT 'N',
  marketplace CHAR(1) NOT NULL DEFAULT 'N', video TEXT NULL,
  habilitado CHAR(1) NOT NULL DEFAULT 'S', cod_forn VARCHAR(50) NULL,
  quantidade_minima VARCHAR(20) NULL,
  PRIMARY KEY (id_produto), KEY idx_produto_site (id_empresa, site, habilitado),
  KEY idx_produto_tipo (id_empresa, id_tipo_produto), KEY idx_produto_codigo (id_empresa, codigo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS categorias (
  id_empresa INT NOT NULL, id_categoria INT NOT NULL AUTO_INCREMENT,
  categoria VARCHAR(255) NOT NULL, titulo_h1 VARCHAR(255) NULL,
  meta_title VARCHAR(255) NULL, meta_description TEXT NULL,
  descricao LONGTEXT NULL, icon VARCHAR(255) NULL,
  habilitado CHAR(1) NOT NULL DEFAULT 'S', url_capa TEXT NULL,
  PRIMARY KEY (id_categoria), KEY idx_categoria_empresa (id_empresa, habilitado)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS subcategorias (
  id_empresa INT NOT NULL, id_categoria INT NOT NULL,
  id_subcategoria INT NOT NULL AUTO_INCREMENT, subcategoria VARCHAR(255) NOT NULL,
  descricao LONGTEXT NULL, icon VARCHAR(255) NULL,
  habilitado CHAR(1) NOT NULL DEFAULT 'S', ordem INT NOT NULL DEFAULT 0,
  PRIMARY KEY (id_subcategoria), KEY idx_subcategoria_categoria (id_empresa, id_categoria, habilitado)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS aux_categorias_produtos (
  id_empresa INT NOT NULL, id_categoria INT NOT NULL, id_produto INT NOT NULL,
  PRIMARY KEY (id_empresa, id_categoria, id_produto), KEY idx_acp_produto (id_empresa, id_produto)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS aux_subcategorias_produtos (
  id_empresa INT NOT NULL, id_subcategoria INT NOT NULL, id_produto INT NOT NULL,
  PRIMARY KEY (id_empresa, id_subcategoria, id_produto), KEY idx_asp_produto (id_empresa, id_produto)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS publicos_alvos (
  id_publico_alvo INT NOT NULL AUTO_INCREMENT, publico_alvo VARCHAR(255) NOT NULL,
  descricao TEXT NULL, ordem INT NOT NULL DEFAULT 0, habilitado CHAR(1) NOT NULL DEFAULT 'S',
  PRIMARY KEY (id_publico_alvo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS datas_promocionais (
  id_data_promocional INT NOT NULL AUTO_INCREMENT, data_promocional VARCHAR(255) NOT NULL,
  data DATE NULL, descricao TEXT NULL, ordem INT NOT NULL DEFAULT 0,
  habilitado CHAR(1) NOT NULL DEFAULT 'S', PRIMARY KEY (id_data_promocional)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS aux_publicos_alvos_produtos (
  id_publico_alvo INT NOT NULL, id_produto INT NOT NULL,
  PRIMARY KEY (id_publico_alvo, id_produto), KEY idx_app_produto (id_produto)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS aux_datas_promocionais_produtos (
  id_data_promocional INT NOT NULL, id_produto INT NOT NULL,
  PRIMARY KEY (id_data_promocional, id_produto), KEY idx_adp_produto (id_produto)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS imagens_produtos (
  id_imagem INT NOT NULL AUTO_INCREMENT, id_produto INT NOT NULL,
  url_imagem TEXT NOT NULL, ordem_imagem INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_imagem), KEY idx_imagens_produto (id_produto, ordem_imagem)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS banners (
  id_empresa INT NOT NULL, id_banner INT NOT NULL AUTO_INCREMENT,
  tipo VARCHAR(50) NOT NULL, titulo VARCHAR(255) NULL, url TEXT NULL,
  id_tipo_produto INT NOT NULL DEFAULT 0, data_inicial DATETIME NULL,
  data_final DATETIME NULL, ordem INT NOT NULL DEFAULT 0,
  habilitado CHAR(1) NOT NULL DEFAULT 'S', cliques INT NULL,
  url_banner TEXT NULL, tamanho_tela VARCHAR(50) NULL,
  PRIMARY KEY (id_banner), KEY idx_banner_empresa (id_empresa, habilitado, ordem)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS landing_pages (
  id_landing_page INT NOT NULL AUTO_INCREMENT, id_empresa INT NOT NULL,
  titulo VARCHAR(255) NOT NULL, url VARCHAR(2048) NOT NULL,
  descricao TEXT NULL, habilitado CHAR(1) NOT NULL DEFAULT 'S',
  PRIMARY KEY (id_landing_page), KEY idx_landing_pages_empresa (id_empresa, id_landing_page)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS usuarios (
  id_empresa INT NOT NULL, id_usuario INT NOT NULL AUTO_INCREMENT,
  usuario VARCHAR(100) NOT NULL, nome VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL, senha VARCHAR(255) NOT NULL,
  ramal VARCHAR(20) NULL, tel VARCHAR(30) NULL, cel VARCHAR(30) NULL,
  endereco VARCHAR(255) NULL, endereco_n VARCHAR(30) NULL,
  endereco_compl VARCHAR(255) NULL, bairro VARCHAR(100) NULL,
  cep VARCHAR(20) NULL, cidade VARCHAR(100) NULL, uf VARCHAR(2) NULL,
  comissao DECIMAL(10,2) NOT NULL DEFAULT 0,
  data_inicial DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  data_final DATETIME NOT NULL DEFAULT '2099-12-31 23:59:59',
  last_login DATETIME NULL, habilitado CHAR(1) NOT NULL DEFAULT 'S',
  last_online DATETIME NULL, last_ip VARCHAR(45) NULL,
  PRIMARY KEY (id_usuario), UNIQUE KEY uq_usuarios_empresa_login (id_empresa, usuario),
  KEY idx_usuarios_empresa_email (id_empresa, email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

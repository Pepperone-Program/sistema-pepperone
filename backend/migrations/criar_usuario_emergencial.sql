-- Execute no banco NOVO depois de bootstrap_catalogo_emergencial.sql.
-- Hash bcrypt da senha temporaria 1234. Troque a senha apos o primeiro acesso.
-- Login inicial para o banco novo. Altere a senha apos entrar.
SET @empresa_id = 1;
SET @login = 'admin';
SET @nome = 'Administrador';
SET @email = 'admin@local.invalid';
SET @bcrypt_hash = '$2a$10$LpmiZsRPudbD6YNvZs.BJ.1s7Ewz1Duy4Gz2wFQd40W7rc9WQX0JG';

INSERT INTO usuarios (id_empresa, usuario, nome, email, senha, data_inicial, data_final, habilitado)
SELECT @empresa_id, LOWER(TRIM(@login)), @nome, @email, @bcrypt_hash,
       NOW(), '2099-12-31 23:59:59', 'S'
WHERE @empresa_id > 0
  AND @login <> ''
  AND @email <> ''
  AND @bcrypt_hash LIKE '$2%'
  AND CHAR_LENGTH(@bcrypt_hash) = 60
  AND NOT EXISTS (
    SELECT 1 FROM usuarios WHERE id_empresa = @empresa_id AND LOWER(usuario) = LOWER(TRIM(@login))
  );

SELECT id_empresa, id_usuario, usuario, nome, email, habilitado, data_final
FROM usuarios WHERE id_empresa = @empresa_id AND LOWER(usuario) = LOWER(TRIM(@login));

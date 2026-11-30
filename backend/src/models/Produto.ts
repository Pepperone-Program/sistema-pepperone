import { adminProductExclusion, adminProductSearch } from './adminProductSearch';
import { getConnection, query } from '@database/connection';
import { PRODUTO_COLUMNS, SITE_PRODUTO_COLUMNS } from './selectColumns';
import type {
  Produto,
  ProdutoCategoria,
  ProdutoImagem,
  CreateProdutoDTO,
  UpdateProdutoDTO,
} from '@/types/produto';

export class ProdutoModel {
  static async create(
    empresaId: number,
    data: CreateProdutoDTO
    ): Promise<any> {
    const sql = `
      INSERT INTO produtos (
        id_empresa, id_tipo_produto, produto, descricao, codigo,
        id_tipo_gravacao_padrao, altura, largura, profundidade, peso,
        caixa1, caixa2, caixa3, caixa4, caixa5, ncm, imagem,
        data_inclusao, data_inicial, data_final, obs, site,
        sugerir_sempre, lancamento, promocao, premium, marketplace,
        video, habilitado, cod_forn, quantidade_minima
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
        NOW(), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      )
    `;

    const values = [
      empresaId,
      data.id_tipo_produto,
      data.produto,
      data.descricao || null,
      data.codigo,
      data.id_tipo_gravacao_padrao || 0,
      data.altura || null,
      data.largura || null,
      data.profundidade || null,
      data.peso || null,
      data.caixa1 || null,
      data.caixa2 || null,
      data.caixa3 || null,
      data.caixa4 || null,
      data.caixa5 || null,
      data.ncm || null,
      data.imagem || null,
      data.data_inicial || null,
      data.data_final || null,
      data.obs || null,
      data.site || 'N',
      data.sugerir_sempre || 'N',
      data.lancamento || 'N',
      data.promocao || 'N',
      data.premium || 'N',
      data.marketplace || 'N',
      data.video || null,
      data.habilitado || 'S',
      data.cod_forn || null,
      data.quantidade_minima || null,
    ];

    const result = await query(sql, values);
    return (result as any).insertId;
  }

  static async findById(
    empresaId: number,
    produtoId: number
  ): Promise<Produto | null> {
    const sql = `SELECT ${PRODUTO_COLUMNS} FROM produtos WHERE id_empresa = ? AND id_produto = ?`;
    const result = await query(sql, [empresaId, produtoId]);
    return (result as any[])[0] || null;
  }

  static async findByIdForSite(
    empresaId: number,
    produtoId: number
  ): Promise<Produto | null> {
    const sql = `
      SELECT ${SITE_PRODUTO_COLUMNS}
      FROM produtos
      WHERE id_empresa = ?
        AND id_produto = ?
        AND habilitado = 'S'
        AND site = 'S'
    `;
    const result = await query(sql, [empresaId, produtoId]);
    return (result as any[])[0] || null;
  }

  static async findByIdsForSite(empresaId: number, produtoIds: number[]): Promise<Produto[]> {
    const uniqueIds = Array.from(new Set(produtoIds.filter((id) => Number.isInteger(id) && id > 0)));
    if (!uniqueIds.length) return [];
    const placeholders = uniqueIds.map(() => '?').join(',');
    return await query(`SELECT ${SITE_PRODUTO_COLUMNS} FROM produtos
      WHERE id_empresa = ? AND site = 'S' AND habilitado = 'S' AND id_produto IN (${placeholders})`,
    [empresaId, ...uniqueIds]) as Produto[];
  }

  static async findImagesByProductIds(produtoIds: number[]): Promise<Map<number, ProdutoImagem[]>> {
    const imagesByProduct = new Map<number, ProdutoImagem[]>();
    const uniqueIds = Array.from(new Set(produtoIds.filter((id) => Number.isInteger(id) && id > 0)));

    if (!uniqueIds.length) {
      return imagesByProduct;
    }

    const chunkSize = 1000;

    for (let start = 0; start < uniqueIds.length; start += chunkSize) {
      const chunk = uniqueIds.slice(start, start + chunkSize);
      const placeholders = chunk.map(() => '?').join(',');
      const rows = (await query(
        `
          SELECT id_imagem, id_produto, url_imagem, ordem_imagem, created_at
          FROM imagens_produtos
          WHERE id_produto IN (${placeholders})
          ORDER BY id_produto ASC, ordem_imagem ASC, id_imagem ASC
        `,
        chunk
      )) as ProdutoImagem[];

      for (const image of rows) {
        const produtoId = Number(image.id_produto);
        const current = imagesByProduct.get(produtoId) || [];
        current.push(image);
        imagesByProduct.set(produtoId, current);
      }
    }

    return imagesByProduct;
  }

  static async findCategoriesByProductIds(
    empresaId: number,
    produtoIds: number[]
  ): Promise<Map<number, ProdutoCategoria[]>> {
    const categoriesByProduct = new Map<number, ProdutoCategoria[]>();
    const uniqueIds = Array.from(new Set(produtoIds.filter((id) => Number.isInteger(id) && id > 0)));

    if (!uniqueIds.length) {
      return categoriesByProduct;
    }

    const chunkSize = 1000;

    for (let start = 0; start < uniqueIds.length; start += chunkSize) {
      const chunk = uniqueIds.slice(start, start + chunkSize);
      const placeholders = chunk.map(() => '?').join(',');
      const rows = (await query(
        `
          SELECT acp.id_produto, c.id_categoria, c.categoria
          FROM aux_categorias_produtos acp
          INNER JOIN categorias c
            ON c.id_empresa = acp.id_empresa AND c.id_categoria = acp.id_categoria
          WHERE acp.id_empresa = ? AND acp.id_produto IN (${placeholders})
          ORDER BY c.categoria ASC, c.id_categoria ASC
        `,
        [empresaId, ...chunk]
      )) as Array<ProdutoCategoria & { id_produto: number }>;

      for (const row of rows) {
        const produtoId = Number(row.id_produto);
        const current = categoriesByProduct.get(produtoId) || [];
        current.push({
          id_categoria: row.id_categoria,
          categoria: row.categoria,
        });
        categoriesByProduct.set(produtoId, current);
      }
    }

    return categoriesByProduct;
  }

  static async findImagesByProductId(produtoId: number): Promise<ProdutoImagem[]> {
    const rows = (await query(
      `
        SELECT id_imagem, id_produto, url_imagem, ordem_imagem, created_at
        FROM imagens_produtos
        WHERE id_produto = ?
        ORDER BY ordem_imagem ASC, id_imagem ASC
      `,
      [produtoId]
    )) as ProdutoImagem[];

    return rows;
  }

  static async insertImage(produtoId: number, urlImagem: string, ordemImagem: number): Promise<number> {
    const result = (await query(
      `
        INSERT INTO imagens_produtos (id_produto, url_imagem, ordem_imagem)
        VALUES (?, ?, ?)
      `,
      [produtoId, urlImagem, ordemImagem]
    )) as { insertId: number };

    return result.insertId;
  }

  static async deleteImage(produtoId: number, imageId: number): Promise<boolean> {
    const result = (await query(
      `
        DELETE FROM imagens_produtos
        WHERE id_produto = ? AND id_imagem = ?
      `,
      [produtoId, imageId]
    )) as { affectedRows: number };

    return result.affectedRows > 0;
  }

  static async findProductLinks(empresaId: number, produtoId: number) {
    const [categorias, subcategorias, publicosAlvos, datasPromocionais] = await Promise.all([
      query(
        `
          SELECT c.id_categoria, c.categoria, c.habilitado
          FROM aux_categorias_produtos acp
          INNER JOIN categorias c
            ON c.id_empresa = acp.id_empresa AND c.id_categoria = acp.id_categoria
          WHERE acp.id_empresa = ? AND acp.id_produto = ?
          ORDER BY c.categoria ASC
        `,
        [empresaId, produtoId]
      ),
      query(
        `
          SELECT s.id_subcategoria, s.id_categoria, s.subcategoria, s.habilitado
          FROM aux_subcategorias_produtos asp
          INNER JOIN subcategorias s
            ON s.id_empresa = asp.id_empresa AND s.id_subcategoria = asp.id_subcategoria
          WHERE asp.id_empresa = ? AND asp.id_produto = ?
          ORDER BY s.ordem ASC, s.subcategoria ASC
        `,
        [empresaId, produtoId]
      ),
      query(
        `
          SELECT pa.id_publico_alvo, pa.publico_alvo, pa.habilitado
          FROM aux_publicos_alvos_produtos app
          INNER JOIN publicos_alvos pa
            ON pa.id_publico_alvo = app.id_publico_alvo
          WHERE app.id_produto = ?
          ORDER BY pa.ordem ASC, pa.publico_alvo ASC
        `,
        [produtoId]
      ),
      query(
        `
          SELECT dp.id_data_promocional, dp.data_promocional, dp.data, dp.habilitado
          FROM aux_datas_promocionais_produtos adp
          INNER JOIN datas_promocionais dp
            ON dp.id_data_promocional = adp.id_data_promocional
          WHERE adp.id_produto = ?
          ORDER BY dp.ordem ASC, dp.data_promocional ASC
        `,
        [produtoId]
      ),
    ]);

    return {
      categorias,
      subcategorias,
      publicos_alvos: publicosAlvos,
      datas_promocionais: datasPromocionais,
    };
  }

  static async reorderImages(produtoId: number, imageIds: number[]): Promise<void> {
    if (!imageIds.length) return;

    const connection = await getConnection();

    try {
      await connection.beginTransaction();

      const placeholders = imageIds.map(() => '?').join(',');
      const rows = (await connection.execute(
        `
          SELECT id_imagem
          FROM imagens_produtos
          WHERE id_produto = ? AND id_imagem IN (${placeholders})
          FOR UPDATE
        `,
        [produtoId, ...imageIds]
      ).then(([result]) => result)) as Array<{ id_imagem: number }>;

      if (rows.length !== imageIds.length) {
        const error = new Error('A nova ordem contem imagens invalidas para este produto') as Error & {
          code: string;
          statusCode: number;
        };
        error.code = 'INVALID_ORDER';
        error.statusCode = 400;
        throw error;
      }

      const temporaryCase = imageIds.map(() => 'WHEN ? THEN ?').join(' ');
      const temporaryValues = imageIds.flatMap((idImagem, index) => [idImagem, -(index + 1)]);
      await connection.execute(
        `
          UPDATE imagens_produtos
          SET ordem_imagem = CASE id_imagem ${temporaryCase} END
          WHERE id_produto = ? AND id_imagem IN (${placeholders})
        `,
        [...temporaryValues, produtoId, ...imageIds]
      );

      const finalCase = imageIds.map(() => 'WHEN ? THEN ?').join(' ');
      const finalValues = imageIds.flatMap((idImagem, index) => [idImagem, index + 1]);
      await connection.execute(
        `
          UPDATE imagens_produtos
          SET ordem_imagem = CASE id_imagem ${finalCase} END
          WHERE id_produto = ? AND id_imagem IN (${placeholders})
        `,
        [...finalValues, produtoId, ...imageIds]
      );

      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  static async findAll(
    empresaId: number,
    page: number = 1,
    limit: number = 100,
    search?: string,
    habilitado?: string,
    site?: string,
    tipoProduto?: string,
    categoria?: string,
    subcategoria?: string,
    orderDirection: 'ASC' | 'DESC' = 'DESC',
    exclude?: string
  ): Promise<{ items: Produto[]; total: number }> {
    let where = 'FROM produtos WHERE id_empresa = ?';
    const values: any[] = [empresaId];

    const searchFilter = adminProductSearch(search);
    where += searchFilter.sql;
    values.push(...searchFilter.values);

    const exclusionFilter = adminProductExclusion(exclude);
    where += exclusionFilter.sql;
    values.push(...exclusionFilter.values);

    if (habilitado === 'S' || habilitado === 'N') {
      where += ' AND habilitado = ?';
      values.push(habilitado);
    }

    if (site === 'S' || site === 'N') {
      where += ' AND site = ?';
      values.push(site);
    }

    if (tipoProduto && Number.isInteger(Number(tipoProduto))) {
      where += ' AND id_tipo_produto = ?';
      values.push(Number(tipoProduto));
    }
    if (categoria && Number.isInteger(Number(categoria))) {
      where += ' AND EXISTS (SELECT 1 FROM aux_categorias_produtos acp WHERE acp.id_empresa = produtos.id_empresa AND acp.id_produto = produtos.id_produto AND acp.id_categoria = ?)';
      values.push(Number(categoria));
    }
    if (subcategoria && Number.isInteger(Number(subcategoria))) {
      where += ' AND EXISTS (SELECT 1 FROM aux_subcategorias_produtos asp WHERE asp.id_empresa = produtos.id_empresa AND asp.id_produto = produtos.id_produto AND asp.id_subcategoria = ?)';
      values.push(Number(subcategoria));
    }

    const countResult = await query(
      `SELECT COUNT(*) as total ${where}`,
      values
    );
    const total = (countResult as any[])[0].total;

    const offset = (page - 1) * limit;
    const safeOrderDirection = orderDirection === 'ASC' ? 'ASC' : 'DESC';
    const sql = `SELECT ${PRODUTO_COLUMNS} ${where} ORDER BY data_inclusao ${safeOrderDirection}, id_produto ${safeOrderDirection} LIMIT ? OFFSET ?`;
    values.push(limit, offset);

    const items = await query(sql, values);
    return { items: items as Produto[], total };
  }

  static async findAllForSite(
    empresaId: number,
    page: number = 1,
    limit: number = 100,
    search?: string
  ): Promise<{ items: Produto[]; total: number }> {
    let where = "FROM produtos WHERE id_empresa = ? AND site = 'S' AND habilitado = 'S'";
    const values: any[] = [empresaId];

    if (search) {
      where += ' AND produto LIKE ?';
      const searchPattern = `%${search}%`;
      values.push(searchPattern);
    }

    const countResult = await query(
      `SELECT COUNT(*) as total ${where}`,
      values
    );
    const total = (countResult as any[])[0].total;

    const offset = (page - 1) * limit;
    const sql = `SELECT ${SITE_PRODUTO_COLUMNS} ${where} ORDER BY data_modificacao DESC, id_produto DESC LIMIT ? OFFSET ?`;
    values.push(limit, offset);

    const items = await query(sql, values);
    return { items: items as Produto[], total };
  }

  static async searchForSite(
    empresaId: number,
    term: string,
    page: number = 1,
    limit: number = 100
  ): Promise<{ items: Produto[]; total: number }> {
    const normalizedTerm = term.trim();
    const literal = normalizedTerm.replace(/[!%_]/g, '!$&');
    const searchPattern = `%${literal}%`;
    const fromWhere = `
      FROM produtos
      WHERE id_empresa = ?
        AND site = 'S'
        AND habilitado = 'S'
        AND produto LIKE ? ESCAPE '!'
    `;
    const filterValues = [empresaId, searchPattern];

    const countResult = await query(
      `SELECT COUNT(*) as total ${fromWhere}`,
      filterValues
    );
    const total = Number((countResult as any[])[0].total);

    const offset = (page - 1) * limit;
    const sql = `
      SELECT ${SITE_PRODUTO_COLUMNS}
      ${fromWhere}
      ORDER BY
        CASE
          WHEN produto = ? THEN 0
          WHEN produto LIKE ? ESCAPE '!' THEN 1
          ELSE 2
        END,
        data_modificacao DESC
      LIMIT ? OFFSET ?
    `;

    const items = await query(sql, [
      ...filterValues,
      normalizedTerm,
      `${literal}%`,
      limit,
      offset,
    ]);
    return { items: items as Produto[], total };
  }

  static async searchByDescriptionForSite(
    empresaId: number,
    term: string,
    page: number = 1,
    limit: number = 100
  ): Promise<{ items: Produto[]; total: number }> {
    const literal = term.trim().replace(/[!%_]/g, '!$&');
    const pattern = `%${literal}%`;
    // Literal substring coverage includes short terms and FULLTEXT stopwords.
    const fromWhere = `FROM produtos WHERE id_empresa = ? AND site = 'S' AND habilitado = 'S'
      AND descricao LIKE ? ESCAPE '!'`;
    const values = [empresaId, pattern];
    const count = await query(`SELECT COUNT(*) AS total ${fromWhere}`, values) as Array<{ total: number }>;
    const total = Number(count[0].total);
    if (total === 0) return { items: [], total };
    const items = await query(`SELECT ${SITE_PRODUTO_COLUMNS} ${fromWhere}
      ORDER BY MATCH(descricao) AGAINST (? IN NATURAL LANGUAGE MODE) DESC,
        data_modificacao DESC, id_produto DESC LIMIT ? OFFSET ?`,
      [...values, term.trim(), limit, (page - 1) * limit]);
    return { items: items as Produto[], total };
  }

  static async searchByCodigoForSite(
    empresaId: number,
    codigo: string
  ): Promise<Produto | null> {
    const result = await query(
      `
        SELECT ${SITE_PRODUTO_COLUMNS}
        FROM produtos
        WHERE id_empresa = ?
          AND site = 'S'
          AND habilitado = 'S'
          AND LOWER(codigo) = LOWER(?)
        LIMIT 1
      `,
      [empresaId, codigo]
    );

    return (result as Produto[])[0] || null;
  }

  static async searchByCodigoLikeForSite(
    empresaId: number,
    codigo: string,
    page: number = 1,
    limit: number = 100
  ): Promise<{ items: Produto[]; total: number }> {
    const sql = `
      SELECT ${SITE_PRODUTO_COLUMNS}
      FROM produtos
      WHERE id_empresa = ?
        AND site = 'S'
        AND habilitado = 'S'
        AND LOWER(codigo) LIKE LOWER(?) ESCAPE '!'
    `;
    const literal = codigo.trim().replace(/[!%_]/g, '!$&');
    const values: any[] = [empresaId, `%${literal}%`];

    const countResult = await query(
      sql.replace(`SELECT ${SITE_PRODUTO_COLUMNS}`, 'SELECT COUNT(*) as total'),
      values
    );
    const total = Number((countResult as any[])[0].total);

    const offset = (page - 1) * limit;
    const items = await query(
      `${sql}
        ORDER BY codigo ASC, id_produto ASC
        LIMIT ? OFFSET ?
      `,
      [...values, limit, offset]
    );

    return { items: items as Produto[], total };
  }

  static async searchBySupplierCodeForSite(
    empresaId: number,
    supplierCode: string,
    page: number = 1,
    limit: number = 100
  ): Promise<{ items: Produto[]; total: number }> {
    const normalizedSupplierCode = supplierCode.trim();
    const sql = `
      SELECT ${SITE_PRODUTO_COLUMNS}
      FROM produtos
      WHERE id_empresa = ?
        AND site = 'S'
        AND habilitado = 'S'
        AND LOWER(cod_forn) = LOWER(?)
    `;
    const values: any[] = [empresaId, normalizedSupplierCode];

    const countResult = await query(
      sql.replace(`SELECT ${SITE_PRODUTO_COLUMNS}`, 'SELECT COUNT(*) as total'),
      values
    );
    const total = Number((countResult as any[])[0].total);

    const offset = (page - 1) * limit;
    const items = await query(
      `${sql}
        ORDER BY codigo ASC, id_produto ASC
        LIMIT ? OFFSET ?
      `,
      [...values, limit, offset]
    );

    return { items: items as Produto[], total };
  }

  static async update(
    empresaId: number,
    produtoId: number,
    data: UpdateProdutoDTO
  ): Promise<boolean> {
    const updates: string[] = [];
    const values: any[] = [];

    Object.entries(data).forEach(([key, value]) => {
      updates.push(`${key} = ?`);
      values.push(value ?? null);
    });

    updates.push('data_modificacao = NOW()');
    values.push(empresaId, produtoId);

    const sql = `
      UPDATE produtos
      SET ${updates.join(', ')}
      WHERE id_empresa = ? AND id_produto = ?
    `;

    const result = await query(sql, values);
    return (result as any).affectedRows > 0;
  }

  static async delete(empresaId: number, produtoId: number): Promise<boolean> {
    const sql = 'DELETE FROM produtos WHERE id_empresa = ? AND id_produto = ?';
    const result = await query(sql, [empresaId, produtoId]);
    return (result as any).affectedRows > 0;
  }

  static async updateImage(
    empresaId: number,
    produtoId: number,
    filename: string | null
  ): Promise<boolean> {
    const sql = `
      UPDATE produtos
      SET imagem = ?, data_modificacao = NOW()
      WHERE id_empresa = ? AND id_produto = ?
    `;
    const result = await query(sql, [filename, empresaId, produtoId]);
    return (result as any).affectedRows > 0;
  }

  static async searchByCodigo(
    empresaId: number,
    codigo: string
  ): Promise<Produto | null> {
    const sql =
      `SELECT ${PRODUTO_COLUMNS} FROM produtos WHERE id_empresa = ? AND codigo = ? LIMIT 1`;
    const result = await query(sql, [empresaId, codigo]);
    return (result as any[])[0] || null;
  }
}

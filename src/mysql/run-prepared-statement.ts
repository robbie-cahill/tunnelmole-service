import { getConnection } from "./connection";

type SqlParameter = string | number | boolean | null | Buffer | Date;
type SqlResult = [object, unknown];

const runPreparedStatement = async (sql: string, parameters: SqlParameter[]): Promise<SqlResult> => {
    const connection = getConnection();

    try {
        return await connection.execute(sql, parameters);
    } catch (error) {
        console.error("Mysql Query Error:");
        console.error(error);
        throw error;
    }
};

export { runPreparedStatement };
export type { SqlParameter };

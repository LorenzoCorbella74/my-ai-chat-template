import { DatabaseSync } from "node:sqlite";

export interface Conversation {
    id: number;
    name: string;
    createdAt: string;
    updatedAt: string;
}

export interface Message {
    id: number;
    conversationId: number;
    role: 'user' | 'assistant';
    content: string;
    createdAt: string;
    stats?: {
        finishReason?: string;
        usage?: {
            promptTokens: number;
            completionTokens: number;
        };
    };
}

export interface MessageStats {
    finishReason?: string;
    usage?: {
        promptTokens: number;
        completionTokens: number;
    };
}

type DatabaseRow = (string | number | null)[];

export class Database {
    private db: DatabaseSync;

    constructor(path: string = "./conversations.db") {
        this.db = new DatabaseSync(path);
        this.initTables();
    }

    private initTables() {
        // Create conversations table
        this.db.exec(`
      CREATE TABLE IF NOT EXISTS conversations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

        // Create messages table
        this.db.exec(`
      CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        conversation_id INTEGER NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
        content TEXT NOT NULL,
        stats TEXT DEFAULT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (conversation_id) REFERENCES conversations (id) ON DELETE CASCADE
      )
    `);

        // Create index for better performance
        this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_messages_conversation_id 
      ON messages (conversation_id)
    `);
    }

    // Conversation CRUD operations
    createConversation(name: string): Conversation {
        const stmt = this.db.prepare(`
  INSERT INTO conversations (name) 
  VALUES (?) 
  RETURNING id, name, created_at, updated_at
`);
        const result = stmt.all(name) as Record<string, unknown>[];
        const row = result[0];

        return {
            id: row.id as number,
            name: row.name as string,
            createdAt: row.created_at as string,
            updatedAt: row.updated_at as string
        };
    }

    getAllConversations(): Conversation[] {
        const stmt = this.db.prepare(`
      SELECT id, name, created_at, updated_at 
      FROM conversations 
      ORDER BY updated_at DESC
    `);
        const result = stmt.all() as Record<string, unknown>[];

        return result.map((row: Record<string, unknown>) => ({
            id: row.id as number,
            name: row.name as string,
            createdAt: row.created_at as string,
            updatedAt: row.updated_at as string
        }));
    }

    getConversation(id: number): Conversation | null {
        const stmt = this.db.prepare(`
      SELECT id, name, created_at, updated_at 
      FROM conversations 
      WHERE id = ?
    `);
        const result = stmt.all(id) as Record<string, unknown>[];

        if (result.length === 0) return null;

        const row = result[0];
        return {
            id: row.id as number,
            name: row.name as string,
            createdAt: row.created_at as string,
            updatedAt: row.updated_at as string
        };
    }

    updateConversation(id: number, name: string): boolean {
        const stmt = this.db.prepare(`
      UPDATE conversations 
      SET name = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);
        const result = stmt.run(name, id);

        return result.changes > 0;
    }

    deleteConversation(id: number): boolean {
        const stmt = this.db.prepare(`DELETE FROM conversations WHERE id = ?`);
        const result = stmt.run(id);

        return result.changes > 0;
    }

    // Message CRUD operations
    addMessage(conversationId: number, role: "user" | "assistant" | "system" | "tool", content: string, stats?: MessageStats): Message {
        const statsJson = stats ? JSON.stringify(stats) : null;
        console.log(`Adding message to conversation ${conversationId}, role: ${role}, stats: ${statsJson}`);

        const insertStmt = this.db.prepare(`
      INSERT INTO messages (conversation_id, role, content, stats) 
      VALUES (?, ?, ?, ?) 
      RETURNING id, conversation_id, role, content, stats, created_at
    `);
        const result = insertStmt.all(conversationId, role, content, statsJson) as Record<string, unknown>[];
        console.log('Insert result:', result);

        // Update conversation's updated_at
        const updateStmt = this.db.prepare(`
      UPDATE conversations 
      SET updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);
        updateStmt.run(conversationId);

        const row = result[0];
        const message = {
            id: row.id as number,
            conversationId: row.conversation_id as number,
            role: row.role as 'user' | 'assistant',
            content: row.content as string,
            stats: row.stats ? JSON.parse(row.stats as string) : undefined,
            createdAt: row.created_at as string
        };
        
        console.log('Returning message:', message);
        return message;
    }

    getMessages(conversationId: number): Message[] {
        const stmt = this.db.prepare(`
      SELECT id, conversation_id, role, content, stats, created_at 
      FROM messages 
      WHERE conversation_id = ? 
      ORDER BY created_at ASC
    `);
        const result = stmt.all(conversationId) as Record<string, unknown>[];

        return result.map((row: Record<string, unknown>) => {
            let parsedStats = undefined;
            if (row.stats && typeof row.stats === 'string') {
                try {
                    parsedStats = JSON.parse(row.stats);
                } catch (_e) {
                    console.warn('Failed to parse stats JSON:', row.stats);
                    parsedStats = undefined;
                }
            }

            return {
                id: row.id as number,
                conversationId: row.conversation_id as number,
                role: row.role as 'user' | 'assistant',
                content: row.content as string,
                stats: parsedStats,
                createdAt: row.created_at as string
            };
        });
    }

    updateMessage(id: number, content: string, stats?: MessageStats): boolean {
        const statsJson = stats ? JSON.stringify(stats) : null;

        const stmt = this.db.prepare(`
      UPDATE messages 
      SET content = ?, stats = ? 
      WHERE id = ?
    `);
        const result = stmt.run(content, statsJson, id);

        return result.changes > 0;
    }

    deleteMessage(id: number): boolean {
        const stmt = this.db.prepare(`DELETE FROM messages WHERE id = ?`);
        const result = stmt.run(id);
        return result.changes > 0;
    }

    close() {
        this.db.close();
    }
}

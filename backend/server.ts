import { Hono } from "@hono/hono";
import { stream } from 'hono/streaming';
import { serve } from '@hono/node-server';
import { createDataStream, streamText, CoreMessage, } from 'ai';
import { createOllama } from "ollama-ai-provider";
import { Database } from "./database.ts";

// https://ai-sdk.dev/cookbook/api-servers/hono

const app = new Hono();

// Add CORS middleware
app.use('*', async (c, next) => {
    // Log all requests
    console.log(`${new Date().toISOString()} - ${c.req.method} ${c.req.url}`);
    
    // Handle CORS
    c.header('Access-Control-Allow-Origin', '*');
    c.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    c.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    
    if (c.req.method === 'OPTIONS') {
        return c.text('', 200);
    }
    
    await next();
});

const db = new Database();

// Conversation endpoints
app.get("/api/conversations", (c) => {
    try {
        const conversations = db.getAllConversations();
        return c.json(conversations);
    } catch (_error) {
        return c.json({ error: "Failed to fetch conversations" }, 500);
    }
});

app.post("/api/conversations", async (c) => {
    try {
        const { name } = await c.req.json();
        if (!name || typeof name !== 'string') {
            return c.json({ error: "Name is required" }, 400);
        }
        const conversation = db.createConversation(name);
        return c.json(conversation, 201);
    } catch (_error) {
        return c.json({ error: "Failed to create conversation" }, 500);
    }
});

app.get("/api/conversations/:id", (c) => {
    try {
        const id = parseInt(c.req.param('id'));
        console.log(`Fetching conversation with ID: ${id}`);
        
        if (isNaN(id)) {
            console.log(`Invalid ID format: ${c.req.param('id')}`);
            return c.json({ error: "Invalid conversation ID" }, 400);
        }
        
        const conversation = db.getConversation(id);
        console.log(`Conversation result:`, conversation);
        
        if (!conversation) {
            console.log(`Conversation with ID ${id} not found`);
            return c.json({ error: "Conversation not found" }, 404);
        }
        return c.json(conversation);
    } catch (error) {
        console.error(`Error fetching conversation:`, error);
        return c.json({ error: "Failed to fetch conversation" }, 500);
    }
});

app.put("/api/conversations/:id", async (c) => {
    try {
        const id = parseInt(c.req.param('id'));
        const { name } = await c.req.json();
        if (!name || typeof name !== 'string') {
            return c.json({ error: "Name is required" }, 400);
        }
        const success = db.updateConversation(id, name);
        if (!success) {
            return c.json({ error: "Conversation not found" }, 404);
        }
        return c.json({ success: true });
    } catch (_error) {
        return c.json({ error: "Failed to update conversation" }, 500);
    }
});

app.delete("/api/conversations/:id", (c) => {
    try {
        const id = parseInt(c.req.param('id'));
        console.log(`DELETE request for conversation ID: ${id}`);
        
        if (isNaN(id)) {
            console.log(`Invalid ID format: ${c.req.param('id')}`);
            return c.json({ error: "Invalid conversation ID" }, 400);
        }
        
        const success = db.deleteConversation(id);
        console.log(`Delete result for ID ${id}:`, success);
        
        if (!success) {
            console.log(`Conversation with ID ${id} not found for deletion`);
            return c.json({ error: "Conversation not found" }, 404);
        }
        return c.json({ success: true });
    } catch (error) {
        console.error(`Error deleting conversation:`, error);
        return c.json({ error: "Failed to delete conversation" }, 500);
    }
});

// add message
app.post('/api/message', async(res)=>{
     const { message,conversationId }: { message: CoreMessage, conversationId?: number } = await res.req.json();
     if (conversationId && message) {
            const added = db.addMessage(conversationId, message.role, message.content as string);
            return res.json({ success: true, item: added});
    }
    res.json({ error: "Failed to add message" }, 500);
})

// Message endpoints
app.get("/api/conversations/:id/messages", (c) => {
    try {
        const conversationId = parseInt(c.req.param('id'));
        console.log(`Fetching messages for conversation ID: ${conversationId}`);
        
        if (isNaN(conversationId)) {
            console.log(`Invalid conversation ID format: ${c.req.param('id')}`);
            return c.json({ error: "Invalid conversation ID" }, 400);
        }
        
        const messages = db.getMessages(conversationId) || [];
        console.log(`Found ${messages.length} messages for conversation ${conversationId}`);
        console.log('Messages data:', JSON.stringify(messages, null, 2));
        
        return c.json(messages);
    } catch (error) {
        console.error(`Error fetching messages for conversation:`, error);
        return c.json({ error: "Failed to fetch messages" }, 500);
    }
});

app.post("/api/chat", async (res) => {
    const { messages, conversationId }: { messages: CoreMessage[], conversationId?: number } = await res.req.json();
    const ollama = createOllama();

    // If conversationId is provided, save user message to database
    if (conversationId) {
        const userMessage = messages[messages.length - 1];
        if (userMessage && userMessage.role === 'user') {
            db.addMessage(conversationId, 'user', userMessage.content as string);
        }
    }

    const result = streamText({
        model: ollama("qwen3:1.7b"),
        system: 'You are a helpful assistant called MAX. Reply always in Italian',
        messages,
    });

    // Mark the response as a v1 data stream:
    res.header('X-Vercel-AI-Data-Stream', 'v1');
    res.header('Content-Type', 'text/plain; charset=utf-8');

    return stream(res, stream => stream.pipe(result.toDataStream()));
});

// not used
app.post('/api/stream-data', (c) => {
    const ollama = createOllama();
    // immediately start streaming the response
    const dataStream = createDataStream({
        execute: (dataStreamWriter) => {
            dataStreamWriter.writeData('initialized call');

            const result = streamText({
                model: ollama("qwen3:1.7b"),
                prompt: 'Invent a new holiday and describe its traditions.',
            });

            result.mergeIntoDataStream(dataStreamWriter);
        },
        onError: error => {
            // Error messages are masked by default for security reasons.
            // If you want to expose the error message to the client, you can do so here:
            return error instanceof Error ? error.message : String(error);
        },
    });

    // Mark the response as a v1 data stream:
    c.header('X-Vercel-AI-Data-Stream', 'v1');
    c.header('Content-Type', 'text/plain; charset=utf-8');

    return stream(c, stream =>
        stream.pipe(dataStream.pipeThrough(new TextEncoderStream())),
    );
});

// Add a catch-all route for debugging
app.all('*', (c) => {
    console.log(`Unmatched request: ${c.req.method} ${c.req.url}`);
    return c.json({ error: `Route not found: ${c.req.method} ${c.req.url}` }, 404);
});

serve({ fetch: app.fetch, port: 8080 });

console.log('🚀 Server running on http://localhost:8080');
console.log('📊 API endpoints available:');
console.log('  GET    /api/conversations');
console.log('  POST   /api/conversations');
console.log('  GET    /api/conversations/:id');
console.log('  PUT    /api/conversations/:id');
console.log('  DELETE /api/conversations/:id');
console.log('  GET    /api/conversations/:id/messages');
console.log('  POST   /api/chat');
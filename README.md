# AI Chat Template

![chat](./doc/chat.png)

A basic chat application built with Angular 19, Deno 2, Hono, Sqlite, Vercel AI SDK, Ollama.

## 🚀 Features

### ✨ Core Functionality
- **Real-time AI Chat**: Stream responses with token usage statistics
- **Conversation Management**: Create, edit, delete, and organize conversations
- **Responsive Design**: Works seamlessly on desktop and mobile devices
- **Theme Support**: Toggle between elegant light and dark themes

### Prerequisites
- **Node.js** (v18 or higher)
- **Deno** (v2 or higher)
- **Angular CLI** (v19 or higher)
- **Vercel AI SDK**  and **Ollama** for AI

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd my-ai-chat-template
   ```

2. **Install frontend dependencies**
   ```bash
   cd frontend
   npm install
   ```

3. **Start the backend server**
   ```bash
   # From project root
   deno run --allow-net --allow-read --allow-write main.ts
   ```

4. **Start the frontend development server**
   ```bash
   # In another terminal, from frontend directory
   ng serve
   ```

5. **Open your browser**
   Navigate to `http://localhost:4200`



**Built with ❤️ in Florence**
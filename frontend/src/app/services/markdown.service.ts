
import { Injectable, inject } from '@angular/core';

import { marked } from 'marked';
import { markedHighlight } from 'marked-highlight';
import highlightJs from 'highlight.js';

export function highlightCodeBlock(code: string, language: string | undefined) {
    if (language) {
        return highlightJs.highlight(code, {
            language,
        }).value;
    }
    return code;
}

@Injectable({
    providedIn: 'root',
})
export class MarkdownService {

    constructor() {
    }
    
    // TODO: NON FUNZIONA!!!
    async markdownToHtml(content: string) {
        /* marked.use(markedHighlight({ highlight: highlightCodeBlock }));
        console.log('Input:', content);
        let output= await marked(content)
        console.log('Output:', output);
        return output; */
        return marked(content);
    }

    /*   async markdownToHtml(content: string) {
          let html = await marked(content);
          let html_with_code = this.formatMessage(html);
          return html_with_code;
      }
  
      async formatMessage(content:string) {
          const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g;
          let formattedContent = content.replace(codeBlockRegex, (match, language, code) => {
              language = language || 'plaintext';
              const highlightedCode = highlightJs.highlight(code.trim(), { language: language }).value;
              const escapedCode = this.dom.bypassSecurityTrustHtml(highlightedCode as string);
              return `<pre><div class="code-header"><span class="code-language">${language}</span><button class="copy-button">Copy</button></div><code class="hljs ${language}">${escapedCode}</code></pre>`;
          });
  
          // Format inline code
          formattedContent = formattedContent.replace(/`([^`\n]+)`/g, '<code>$1</code>');
  
          // Use marked for the rest of the content
           formattedContent = /* DOMPurify.sanitize( await marked.parse(formattedContent)/* );
  
          return formattedContent;
      } */
}
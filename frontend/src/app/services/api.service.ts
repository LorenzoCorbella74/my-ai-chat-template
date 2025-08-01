import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { CoreMessage } from 'ai';

export type Stats = {
    finishReason: string,
    usage: {
        promptTokens: number,
        completionTokens: number
    }
};

const API_URL = '/api';

@Injectable({
    providedIn: 'root',
})
export class ChatService {
    constructor(private http: HttpClient) { }

    streamFromAI(url: string, options: RequestInit): Observable<string | Stats> {
        return new Observable(observer => {
            fetch(url, options)
                .then(response => {
                    const reader = response.body?.getReader();
                    const decoder = new TextDecoder();
                    const readChunk = () => {
                        reader?.read().then(({ done, value }) => {
                            if (done) {
                                observer.complete();
                                return;
                            }
                            let chunk = decoder.decode(value, { stream: true })
                            const lines = chunk.split('\n');
                            // console.log(lines) // sono due ['0:" metodo"', '']

                            for (const line of lines) {
                                if (line.startsWith('0:')) {
                                    let data = line.slice(2);
                                    data = data.replace(/"/g, '').replace(/\\n/g, '<br>');
                                    observer.next(data);
                                }
                                if (line.startsWith('d:')) {
                                    // "d:{\"finishReason\":\"stop\",\"usage\":{\"promptTokens\":30,\"completionTokens\":88}
                                    let data = line.slice(2)
                                    observer.next(JSON.parse(data) as Stats);
                                }
                            }
                            readChunk();
                        });
                    };
                    readChunk();
                })
                .catch(err => observer.error(err));
        });
    }

    chat(payload: { messages: CoreMessage[], conversationId?: number }): Observable<string | Stats> {
        return this.streamFromAI(API_URL + '/chat', { method: 'POST', body: JSON.stringify(payload) });
    }

}
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, of } from 'rxjs';
import { tap } from 'rxjs/operators';

import {Conversation, Message} from '../models'

const API_URL = '/api';

@Injectable({
  providedIn: 'root',
})
export class ConversationService {
  private conversationsSubject = new BehaviorSubject<Conversation[]>([]);
  private currentConversationSubject = new BehaviorSubject<Conversation | null>(null);
  private messagesSubject = new BehaviorSubject<Message[]>([]);

  public conversations$ = this.conversationsSubject.asObservable();
  public currentConversation$ = this.currentConversationSubject.asObservable();
  public messages$ = this.messagesSubject.asObservable();

  constructor(private http: HttpClient) {
    this.loadConversations()
  }

  loadConversations() {
    this.http.get<Conversation[]>(`${API_URL}/conversations`)
      .pipe(tap(conversations => this.conversationsSubject.next(conversations)))
      .subscribe()
  }

  createConversation(name: string): Observable<Conversation> {
    return this.http.post<Conversation>(`${API_URL}/conversations`, { name })
    .pipe(
      tap(newConversation => {
        const current = this.conversationsSubject.value;
        this.conversationsSubject.next([newConversation, ...current]);
        this.selectConversation(newConversation);
      })
    );
  }

  updateConversation(id: number, name: string): Observable<{ success: boolean }> {
    return this.http.put<{ success: boolean }>(`${API_URL}/conversations/${id}`, { name }).pipe(
      tap(() => {
        const conversations = this.conversationsSubject.value.map(conv =>
          conv.id === id ? { ...conv, name } : conv
        );
        this.conversationsSubject.next(conversations);

        const current = this.currentConversationSubject.value;
        if (current && current.id === id) {
          this.currentConversationSubject.next({ ...current, name });
        }
      })
    );
  }

  deleteConversation(id: number): Observable<{ success: boolean }> {
    return this.http.delete<{ success: boolean }>(`${API_URL}/conversations/${id}`).pipe(
      tap(() => {
        const conversations = this.conversationsSubject.value.filter(conv => conv.id !== id);
        this.conversationsSubject.next(conversations);

        const current = this.currentConversationSubject.value;
        if (current && current.id === id) {
          this.currentConversationSubject.next(null);
          this.messagesSubject.next([]);
        }
      })
    );
  }

  selectConversation(conversation: Conversation): void {
    console.log('Selecting conversation:', conversation);
    this.currentConversationSubject.next(conversation);
    this.loadMessages(conversation.id).subscribe({
      next: (messages) => {
        console.log('Loaded messages for conversation', conversation.id, ':', messages);
      },
      error: (error) => {
        console.error('Error loading messages:', error);
      }
    });
  }

  // Message operations
  loadMessages(conversationId: number): Observable<Message[]> {
    if (!conversationId) {
      console.error('Invalid conversation ID:', conversationId);
      return of([]);
    }
    return this.http.get<Message[]>(`${API_URL}/conversations/${conversationId}/messages`).pipe(
      tap(messages => {
        console.log('Messages loaded:', messages);
        this.messagesSubject.next(messages);
      })
    );
  }

  addMessageToCurrentConversation(message: Omit<Message, 'id' | 'conversationId' | 'createdAt'>): void {
    const current = this.currentConversationSubject.value;
    if (!current) return;

    const newMessage: Message = {
      id: Date.now(), // Temporary ID
      conversationId: current.id,
      createdAt: new Date().toISOString(),
      ...message,
    };

    const currentMessages = this.messagesSubject.value;
    this.messagesSubject.next([...currentMessages, newMessage]);

    if (message.role === 'assistant') {
      this.http.post(`${API_URL}/message`, { message: newMessage, conversationId: current.id }).subscribe({
        next: (result) => console.log('Added message: ', result),
        error: (err) => console.log(err)
      });
    }
  }

}

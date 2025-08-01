import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-conversation-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    @if (isVisible) {
      <div class="dialog-overlay" (click)="onCancel()">
        <div class="dialog-content" (click)="$event.stopPropagation()">
          <div class="dialog-header">
            <h3>{{ title }}</h3>
            <button class="close-btn" (click)="onCancel()">×</button>
          </div>
          
          <div class="dialog-body">
            <label for="conversationName">Conversation Name:</label>
            <input 
              id="conversationName"
              type="text" 
              [(ngModel)]="conversationName"
              (keydown.enter)="onConfirm()"
              (keydown.escape)="onCancel()"
              placeholder="Enter conversation name..."
              class="name-input"
              #nameInput
            />
          </div>
          
          <div class="dialog-footer">
            <button class="btn btn-cancel" (click)="onCancel()">Cancel</button>
            <button 
              class="btn btn-confirm" 
              (click)="onConfirm()"
              [disabled]="!conversationName.trim()"
            >
              Create
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .dialog-overlay {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.5);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 1000;
    }

    .dialog-content {
      background: white;
      border-radius: 8px;
      min-width: 400px;
      max-width: 90vw;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
      animation: slideIn 0.2s ease-out;
    }

    @keyframes slideIn {
      from {
        transform: translateY(-50px);
        opacity: 0;
      }
      to {
        transform: translateY(0);
        opacity: 1;
      }
    }

    .dialog-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20px 24px 16px;
      border-bottom: 1px solid #e1e5e9;
    }

    .dialog-header h3 {
      margin: 0;
      color: #333;
      font-size: 1.2rem;
    }

    .close-btn {
      background: none;
      border: none;
      font-size: 24px;
      cursor: pointer;
      color: #666;
      padding: 0;
      width: 32px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 4px;
      transition: background-color 0.2s;
    }

    .close-btn:hover {
      background-color: #f5f5f5;
    }

    .dialog-body {
      padding: 20px 24px;
    }

    .dialog-body label {
      display: block;
      margin-bottom: 8px;
      font-weight: 500;
      color: #333;
    }

    .name-input {
      width: 100%;
      padding: 12px 16px;
      border: 1px solid #ddd;
      border-radius: 6px;
      font-size: 1rem;
      outline: none;
      transition: border-color 0.2s;
      box-sizing: border-box;
    }

    .name-input:focus {
      border-color: var(--primary-color);
      box-shadow: 0 0 0 2px rgba(107, 114, 128, 0.1);
    }

    .dialog-footer {
      display: flex;
      justify-content: flex-end;
      gap: 12px;
      padding: 16px 24px 20px;
      border-top: 1px solid #e1e5e9;
    }

    .btn {
      padding: 10px 20px;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      font-size: 0.9rem;
      transition: all 0.2s;
      font-weight: 500;
    }

    .btn-cancel {
      background: #f5f5f5;
      color: #666;
    }

    .btn-cancel:hover {
      background: #e1e1e1;
    }

    .btn-confirm {
      background: var(--primary-color);
      color: white;
    }

    .btn-confirm:hover:not(:disabled) {
      background: var(--primary-hover);
    }

    .btn-confirm:disabled {
      background: #ccc;
      cursor: not-allowed;
    }

    /* Dark theme styles */
    :host-context(body.dark-theme) .dialog-content {
      background: #2d2d2d;
      color: #ffffff;
    }

    :host-context(body.dark-theme) .dialog-header {
      border-bottom-color: #404040;
    }

    :host-context(body.dark-theme) .dialog-header h3 {
      color: #ffffff;
    }

    :host-context(body.dark-theme) .close-btn {
      color: #cccccc;
    }

    :host-context(body.dark-theme) .close-btn:hover {
      background-color: #404040;
      color: #ffffff;
    }

    :host-context(body.dark-theme) .dialog-body label {
      color: #ffffff;
    }

    :host-context(body.dark-theme) .name-input {
      background: #404040;
      border-color: #555555;
      color: #ffffff;
    }

    :host-context(body.dark-theme) .name-input::placeholder {
      color: #cccccc;
    }

    :host-context(body.dark-theme) .name-input:focus {
      border-color: var(--primary-color);
      box-shadow: 0 0 0 2px rgba(107, 114, 128, 0.2);
    }

    :host-context(body.dark-theme) .dialog-footer {
      border-top-color: #404040;
    }

    :host-context(body.dark-theme) .btn-cancel {
      background: #404040;
      color: #cccccc;
    }

    :host-context(body.dark-theme) .btn-cancel:hover {
      background: #555555;
      color: #ffffff;
    }

    :host-context(body.dark-theme) .btn-confirm:disabled {
      background: #555555;
      color: #888888;
    }
  `]
})
export class ConversationDialogComponent {
  @Input() isVisible = false;
  @Input() title = 'New Conversation';
  @Output() confirm = new EventEmitter<string>();
  @Output() cancel = new EventEmitter<void>();

  conversationName = '';

  ngOnChanges() {
    if (this.isVisible) {
      this.conversationName = '';
      // Focus the input after the dialog opens
      setTimeout(() => {
        const input = document.getElementById('conversationName') as HTMLInputElement;
        if (input) {
          input.focus();
        }
      }, 100);
    }
  }

  onConfirm() {
    if (this.conversationName.trim()) {
      this.confirm.emit(this.conversationName.trim());
      this.conversationName = '';
    }
  }

  onCancel() {
    this.cancel.emit();
    this.conversationName = '';
  }
}

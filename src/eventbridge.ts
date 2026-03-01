/**
 * Event Bridge Implementation
 * WebWaka Organ Layer - Finance Domain
 */

import { IEventBridge } from './interfaces';

/**
 * Simple in-memory Event Bridge for local testing
 * In production, this would wrap AWS EventBridge or similar
 */
export class LocalEventBridge implements IEventBridge {
  private handlers: Map<string, Array<(payload: any) => Promise<void>>> = new Map();

  /**
   * Publish an event to a topic
   */
  async publish(topic: string, payload: any): Promise<void> {
    const topicHandlers = this.handlers.get(topic) || [];
    
    // Execute all handlers asynchronously
    const promises = topicHandlers.map(handler => {
      return handler(payload).catch(err => {
        console.error(`Error in event handler for topic ${topic}:`, err);
      });
    });

    await Promise.all(promises);
  }

  /**
   * Subscribe to a topic
   */
  subscribe(topic: string, handler: (payload: any) => Promise<void>): void {
    const topicHandlers = this.handlers.get(topic) || [];
    topicHandlers.push(handler);
    this.handlers.set(topic, topicHandlers);
  }
}

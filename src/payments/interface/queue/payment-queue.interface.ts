export interface IRabbitMQConfig {
  queue: string;
  prefetch?: number;
  durable?: boolean;

  exchange?: {
    name: string;
    type: 'direct' | 'topic' | 'fanout' | 'headers';
    durable?: boolean;
    routingKey?: string;
  };

  deadLetter?: {
    enabled: boolean;
    queue: string;
    exchange: string;
    routingKey?: string;
  };

  retry?: {
    enabled: boolean;
    maxRetries: number;
    delay: number;
  };
}

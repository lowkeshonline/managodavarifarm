export class OrderNumberConflictError extends Error {
  constructor() {
    super("Order number already exists.");
    this.name = "OrderNumberConflictError";
  }
}

export class OrderValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OrderValidationError";
  }
}

export class DeliveryHubUnavailableError extends OrderValidationError {
  constructor(
    message = "The selected delivery hub is no longer available. Please choose another delivery hub.",
  ) {
    super(message);
    this.name = "DeliveryHubUnavailableError";
  }
}

export class DeliveryCheckUnavailableError extends Error {
  constructor(message = "Delivery availability is temporarily unavailable. Please try again in a moment.") {
    super(message);
    this.name = "DeliveryCheckUnavailableError";
  }
}

export class OrderingPausedError extends Error {
  constructor() {
    super("We are not accepting new orders right now.");
    this.name = "OrderingPausedError";
  }
}

export class OrderNotFoundError extends Error {
  constructor() {
    super("Order not found.");
    this.name = "OrderNotFoundError";
  }
}

export class OrderStateError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OrderStateError";
  }
}

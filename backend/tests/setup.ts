// Setup global para todos los tests

// Mock de console para tests más limpios (opcional)
global.console = {
  ...console,
  log: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
};

// Mock de variables de entorno para tests
process.env.AWS_REGION = 'us-east-1';
process.env.AWS_ACCESS_KEY_ID = 'test-key-id';
process.env.AWS_SECRET_ACCESS_KEY = 'test-secret-key';
process.env.AWS_TRANSCRIBE_INPUT_BUCKET = 'test-input-bucket';
process.env.AWS_TRANSCRIBE_OUTPUT_BUCKET = 'test-output-bucket';
process.env.AWS_TRANSCRIBE_ROLE_ARN = 'arn:aws:iam::123456789:role/test-role';
process.env.NODE_ENV = 'test';

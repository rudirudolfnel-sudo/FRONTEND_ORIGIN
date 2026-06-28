const Encryption = require('../encryption');

describe('Encryption', () => {
  let encryption;
  const testKey = 'test-encryption-key-32-bytes-long';

  beforeEach(() => {
    encryption = new Encryption(testKey);
  });

  describe('encrypt', () => {
    it('should encrypt a string', () => {
      const plaintext = 'Hello, World!';
      const encrypted = encryption.encrypt(plaintext);
      
      expect(encrypted).toBeDefined();
      expect(typeof encrypted).toBe('string');
      expect(encrypted).not.toBe(plaintext);
    });

    it('should produce different ciphertext for same plaintext', () => {
      const plaintext = 'Hello, World!';
      const encrypted1 = encryption.encrypt(plaintext);
      const encrypted2 = encryption.encrypt(plaintext);
      
      expect(encrypted1).not.toBe(encrypted2);
    });

    it('should encrypt an object', () => {
      const plaintext = { message: 'Hello', count: 42 };
      const encrypted = encryption.encrypt(plaintext);
      
      expect(encrypted).toBeDefined();
      expect(typeof encrypted).toBe('string');
    });
  });

  describe('decrypt', () => {
    it('should decrypt to original string', () => {
      const plaintext = 'Hello, World!';
      const encrypted = encryption.encrypt(plaintext);
      const decrypted = encryption.decrypt(encrypted);
      
      expect(decrypted).toBe(plaintext);
    });

    it('should decrypt to original object', () => {
      const plaintext = { message: 'Hello', count: 42 };
      const encrypted = encryption.encrypt(plaintext);
      const decrypted = encryption.decrypt(encrypted);
      
      expect(decrypted).toEqual(plaintext);
    });

    it('should throw error for invalid ciphertext', () => {
      expect(() => {
        encryption.decrypt('invalid-ciphertext');
      }).toThrow();
    });
  });

  describe('encryptFields', () => {
    it('should encrypt specified fields in an object', () => {
      const data = {
        name: 'John',
        apiKey: 'secret-key',
        password: 'secret-password',
      };
      
      const encrypted = encryption.encryptFields(data, ['apiKey', 'password']);
      
      expect(encrypted.name).toBe('John');
      expect(encrypted.apiKey).not.toBe('secret-key');
      expect(encrypted.password).not.toBe('secret-password');
    });

    it('should return original object if no fields specified', () => {
      const data = { name: 'John', apiKey: 'secret-key' };
      const encrypted = encryption.encryptFields(data, []);
      
      expect(encrypted).toEqual(data);
    });
  });

  describe('decryptFields', () => {
    it('should decrypt specified fields in an object', () => {
      const data = {
        name: 'John',
        apiKey: 'secret-key',
        password: 'secret-password',
      };
      
      const encrypted = encryption.encryptFields(data, ['apiKey', 'password']);
      const decrypted = encryption.decryptFields(encrypted, ['apiKey', 'password']);
      
      expect(decrypted.name).toBe('John');
      expect(decrypted.apiKey).toBe('secret-key');
      expect(decrypted.password).toBe('secret-password');
    });
  });
});

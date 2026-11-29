"""Synthetic data-only GGUF; no trained weights or executable payload."""
import struct

def minimal_gguf():
    name = b'fixture'
    header = b'GGUF' + struct.pack('<IQQ', 3, 1, 0)
    header += struct.pack('<Q', len(name)) + name
    header += struct.pack('<IQIQ', 1, 240, 0, 0)
    header += b'\0' * (-len(header) % 32)
    return header + b'\0' * (240 * 4)

// Read-only format policy, not a malware verdict. Never deserialize model data.
export function inspectModelArtifact(name, bytes) {
  const prefix = (...values) => values.every((value, i) => bytes[i] === value);
  let rule, title;
  if (/\.(?:pkl|pickle|pt|pth|ckpt|joblib|dill|bin|h5|hdf5|keras)$/i.test(name) ||
      (bytes[0] === 0x80 && bytes[1] <= 5) || prefix(0x93, 0x4e, 0x55, 0x4d, 0x50, 0x59)) {
    rule = 'model.unsafe_serialization'; title = 'コード実行を伴う可能性のあるモデル保存形式';
  } else if (prefix(0x4d, 0x5a) || prefix(0x7f, 0x45, 0x4c, 0x46) ||
      prefix(0xcf, 0xfa, 0xed, 0xfe) || prefix(0xce, 0xfa, 0xed, 0xfe) ||
      prefix(0xfe, 0xed, 0xfa, 0xcf) || prefix(0xfe, 0xed, 0xfa, 0xce) || prefix(0xca, 0xfe, 0xba, 0xbe)) {
    rule = 'model.executable_payload'; title = '実行ファイルの内容を検知';
  } else if (prefix(0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c) || prefix(0x52, 0x61, 0x72, 0x21)) {
    rule = 'model.uninspected_archive'; title = '内部を検査できない圧縮形式';
  } else if (/\.(?:gguf|safetensors|onnx|npy|npz)$/i.test(name) || prefix(0x47, 0x47, 0x55, 0x46)) {
    rule = 'model.weights_require_inspection'; title = '専用の読み込み前検査が必要なモデル重み';
  }
  if (!rule) return [];
  return [{ id: `${rule}:1`, rule, kind: 'code', severity: 'high', line: 1, endLine: 1, title,
    why: '形式または内容を検知しました。マルウェアと断定するものではありませんが、コード整理経路で実行・変換しません。',
    remediation: '配布元・固定版・読み込み方式を確認してください。対応するモデル専用経路で検査し、検査できない版は使用しないでください。' }];
}

export function inspectModelConfiguration(name, source) {
  if (!/(?:^|\/)(?:config|tokenizer_config|adapter_config)\.json$/i.test(name)) return [];
  let value;
  try { value = JSON.parse(source); } catch { return []; } // Normal syntax handling remains separate.
  if (!value || typeof value !== 'object' || Array.isArray(value)) return [];
  if (value.trust_remote_code !== true && (!value.auto_map || typeof value.auto_map !== 'object' || !Object.keys(value.auto_map).length)) return [];
  return [{ id: 'model.remote_code:1', rule: 'model.remote_code', kind: 'code', severity: 'high', line: 1, endLine: 1,
    title: '外部のモデル実装を読み込む設定', why: '設定に外部コードを選択する指定があります。重みだけの読み込みとは異なります。',
    remediation: '外部コードの自動実行を有効にせず、実装と依存の固定版を独立に確認してください。' }];
}

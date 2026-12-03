// 画面の移り方とキーボードの近道の文言（spec-128）。日本語の元の文の後に、英語・中国語・韓国語・スペイン語・アラビア語。
export const NOAH_NAVIGATION_MESSAGES = {
  'キーボードの近道': ['Keyboard shortcuts', '键盘快捷键', '키보드 단축키', 'Atajos de teclado', 'اختصارات لوحة المفاتيح'],
  'ホームへ': ['Go to Home', '前往首页', '홈으로', 'Ir a Inicio', 'الانتقال إلى الرئيسية'],
  'Agentエンジニアリングへ': ['Go to Agent engineering', '前往 Agent 工程', 'Agent 엔지니어링으로', 'Ir a Ingeniería de agentes', 'الانتقال إلى هندسة الوكلاء'],
  '実行中へ': ['Go to Running', '前往运行中', '실행 중으로', 'Ir a En curso', 'الانتقال إلى قيد التشغيل'],
  '保存した成果へ': ['Go to Saved results', '前往已保存的成果', '저장한 결과로', 'Ir a Resultados guardados', 'الانتقال إلى النتائج المحفوظة'],
  '開いている枠を閉じる': ['Close the open panel', '关闭打开的面板', '열린 패널 닫기', 'Cerrar el panel abierto', 'إغلاق اللوحة المفتوحة'],
  '近道の一覧を閉じる': ['Close keyboard shortcuts', '关闭键盘快捷键', '키보드 단축키 닫기', 'Cerrar atajos de teclado', 'إغلاق اختصارات لوحة المفاتيح'],
  '続けて押す': ['then', '然后按', '이어서', 'luego', 'ثم'],
} satisfies Record<string, readonly [string, string, string, string, string]>;

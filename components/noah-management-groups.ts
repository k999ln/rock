import { BarChart3, Bot, Briefcase, Cable } from 'lucide-react';

export const noahManagementGroups = [
  {
    id: 'work', label: '仕事・成果', Icon: Briefcase,
    items: [
      ['activity', '実行中のAgent'],
      ['saved', '保存したもの'],
    ],
  },
  {
    id: 'store', label: 'Agent・ストア', Icon: Bot,
    items: [
      ['agents', '自分のAgent'],
      ['engineering', 'Agent Engineering'],
      ['publish', 'ストアに載せる'],
      ['outbox', '送信履歴'],
      ['sales', '初回の売上'],
      ['purchases', '購入履歴'],
    ],
  },
  {
    id: 'cloud', label: '利用状況・クラウド', Icon: BarChart3,
    items: [
      ['usage', '利用状況とクラウド明細'],
      ['settings', 'クラウドの設定'],
      ['esim', 'eSIM専用クラウド（準備中）'],
      ['status', '専用クラウドの接続状況を確認'],
    ],
  },
  {
    id: 'connections', label: '端末・接続', Icon: Cable,
    items: [
      ['devices', '端末・実行先'],
      ['network', '接続の管理'],
      ['pair', '端末の追加・解除'],
      ['mac', 'Mac Runnerの接続承認'],
      ['registration', '外部サービスの登録確認'],
    ],
  },
] as const;

export type NoahManagementGroup = typeof noahManagementGroups[number];
export type NoahManagementView = NoahManagementGroup['items'][number][0] | 'revenue';

import { BarChart3, Bot, Briefcase, Cable } from 'lucide-react';

/** Public management links shared by the profile and the three-dot menu. */
export const noahManagementGroups = [
  {
    id: 'work', label: '仕事・成果', Icon: Briefcase,
    links: [
      ['/noah/activity', '実行中のAgent'],
      ['/taurus', '保存一覧'],
      ['/noah/saved?tab=results', '成果'],
      ['/noah/saved?tab=boards', 'ボード'],
      ['/noah/saved?tab=roles', '担当'],
      ['/noah/saved?tab=files', 'ファイル'],
    ],
  },
  {
    id: 'store', label: 'Agent・ストア', Icon: Bot,
    links: [
      ['/leo', '自分のAgent'],
      ['/noah/engineering', 'Agentエンジニアリング'],
      ['/noah/engineering?step=publish#engineering-work', 'ストアに載せる'],
      ['/noah/outbox', '送信履歴'],
      ['/noah/first-earning', '初回の売上'],
      ['/noah/purchases', '購入履歴'],
    ],
  },
  {
    id: 'cloud', label: '利用状況・クラウド', Icon: BarChart3,
    links: [
      ['/noah/usage', '利用状況とクラウド明細'],
      ['/noah/free-cloud', 'クラウドの設定'],
      ['/noah/esim', 'eSIM専用クラウド（準備中）'],
      ['/api/noah/cloud-work', '専用クラウドの接続状況を確認'],
    ],
  },
  {
    id: 'connections', label: '端末・接続', Icon: Cable,
    links: [
      ['/sagittarius', '端末・実行先'],
      ['/aquarius', '接続の管理'],
      ['/connect/device', '端末の追加・解除'],
      ['/noah/mac/connect', 'Mac Runnerの接続承認'],
      ['/noah/registration/browser', '外部サービスの登録確認'],
    ],
  },
] as const;

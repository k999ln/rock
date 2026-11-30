import type { NoahAgentCard } from './noah-agent-cards';
import type { NoahPinVideo } from './noah-pin-video';

type AssignedCover = readonly [projectId: string, asset: string, sourceId: string];
const covers: readonly AssignedCover[] = [
  // fr · LTX-2.5 Multiple Subject Reference
  ['project-b7570fc8f945990a7051fbea78cc963d4af6e94a1adaa49b0451bccefc44bde7', '873882d2137dc0213b95b1a47f66ff17', '44e2a8a95072a9e2059795e51012f091e34c981e045f79a82a1a6304c920c548'],
  // fr-01 · modelforge-mcp
  ['project-3893bb32559e87fc2f3459577e171a4dd58bd1c66e50f60fd4191257c1b5ef67', 'b82aa63655c3702be6a228278c867c71', '405f995c3d690602f14a9d1f8a79089886f82b06481dfb4789f594af7c0bb898'],
  // fr-02 · @slatesvideo/mcp-server
  ['project-8894dc2e5960ca8181669f6d7f391ab2728b9475fa7cc4c50d145e7461d90354', '0235f66f83ec5f89726efd89196d0a12', '1081ede05f2b3d45325c35df016dc2d432ac4f2750b0f7112e6ac4014286ced3'],
  // fr-03 · 1000ri-jp/atsurae
  ['project-95213343476c8c463053b79177815b62226d25ec045f5753b5e4cc46fc66864d', '49735d74616779571d084fe48526d973', 'dde3a5d10add2423ccd22ff0ad7dd50b5b4a3e8b3288c47a610a4a88de0884f9'],
  // fr-04 · Multi-Agent AI - Chess
  ['project-38d6cf7dc9bf88da733f6a48a5e7a2d91b874671e93d3989eb3911fe510aa2bb', '6a99b804f4951eac933c95f050764d0c', 'cf5e71daede0555ac3230011761fb4fda2e8c8736c5c920ffafa9a369976a703'],
  // fr-05 · TwoPass
  ['project-73b9aea9732d967eb1395341d0b4890d1ec84a7bf7483b6eb03a26107aae120f', 'd32b4faf5c6a937fab6b603e972cde3d', '6ae7c630827475f4f534ef629619e981eb72213ed867597a34cae0a98274747f'],
  // fr-06 · aimusicvideogen-com/music-video-cli
  ['project-03ddf9fa70dd10b95e076538f4abc078e03a18886d12a07cd8d2b047a5d25626', '7e362bb7c44d19de45f6ec7b7194909f', 'ed63b4f6be653e8879267492a3d15585d4a40c84844247a1bcc29da7b2f7d663'],
  // fr-07 · LTX-2.5 Person and Reference
  ['project-dab21d2aa9450f0b0de30f4b1a831cbbd6e93f7e7242b350b835bc3975e45917', '95e9966a3b716ff979c93bdc30e8971c', 'c31f5ae1f535b8a78ba948a643ffa718e2a881e663fc4c73c64294c193182014'],
  // fr-08 · genframe
  ['project-db2a3e2d07e48566f62c50c856c90081bfc5f5c1ff00f486a65a27bcdbff7080', '0f1772a7ebf85e153ea814b2f786e2cd', '80a53241d722e623304b9354c824b37ba156744189993e47f10c7fc4a2fc4bc7'],
  // fr-09 · SoccerNarrate
  ['project-bce7d0949a09879505676da9ca84173ade78a5135fe445fc9161e5ef27f2273c', '395fbfb8be27574a50bc7a1c7b4cb8be', '59a433c807831d9765701af92cccf47f38a19d45699b120d9652234d75465cf5'],
  // fr-10 · SpaceTimeVLM
  ['project-0f3ebe350cde5d7d4baa5b21ec8ea7e328a7536cab039146bdc11df6883bc1ac', 'e3524dc0b91b501cbfd559b937110ad2', '4dab1ee141077f939eb0757f112013f4ed471bc30a2ab4915587dbc9ad9df958'],
  // fr-11 · LTX Motion Studio
  ['project-8beb5a638a6717aa333618033af20726d4457ae9b2e7e29e3e14080ab9fd8517', '83c9601d5562bf2d63ee9345d0f0d52e', '74a7f30fd8bcaf092cafbbf93523d30f9f5dea178a677911936376ce31eac517'],
  // fr-12 · AetherWave-Studio/aetherwave-mcp
  ['project-a92f28a341a4db02d7441cb41d70719137ad8739abba0124beaed595203e9a64', '76997285b403fe8352090a5cb7ccbebb', '7ade3011d5a9b1151649c91dd491aeb4178d6b9878f88e1cf96af7594b26f1da'],
  // fr-13 · ArcReel
  ['project-b98c5a1a5ddee55035cbc74efc0b7f24e5e440a746d39a8f404368c28cc4c029', '7336463eb482f38dd218d45f9b4a072a', '503b7d34a8044c231ef99062da0fb6873bc8e5830bacf746ee9b2ac6185f9571'],
  // fr-14 · @rusticstack/agent-art
  ['project-a6b3dc98054179521bb5231ebe7c950eaf16886d338f85fa5869bb91b11dc9ff', '4284ebebabbe2a035e049d16df56c26c', '7a70bb430baf5a60b0011d82c5d46fc9f390857c8872b5328f56648fb86d5626'],
  // fr-15 · @starreel/mcp
  ['project-3a48ae2de10e0e75610e2ae4caf288775c3d27e257d81e457d907df9d210c726', '647e46359e0837774d15cc6f6f98317e', '6367723ad978ce394837448f17590494a0a4ca8e2e3163c096d3db122b4cb018'],
  // fr-16 · LTX-2.5 Motion and Sound
  ['project-f4ff3a65f24783316c93a618647f123d2618ff7b8df042e473d262c0fc2184fe', '7363eb2f55fb5d170aba83ee9702b9b0', '4b0949d3f9b8efa313cd6be482acc7e663120e515c543ef403aacce4773d50b5'],
];

const mediaRoot = '/noah/assigned-clips';
const sourceUrl = 'https://higgsfield.ai/seedance-2-community';

export const noahAssignedPinVideos: ReadonlyMap<string, NoahPinVideo> = new Map(
  covers.map(([projectId, asset, sourceId]) => [projectId, {
    url: `${mediaRoot}/${asset}.mp4`,
    poster: `${mediaRoot}/${asset}.jpg`,
    width: 360,
    height: 480,
    seconds: 6,
    source: 'higgsfield',
    sourceId: `seedance-2-0-${sourceId}`,
    sourceUrl,
    ai: true,
  }]),
);

export function withNoahAssignedPinVideo<T extends Pick<NoahAgentCard, 'id' | 'feedbackId' | 'marketplace' | 'pinVideo'>>(card: T): T {
  const pinVideo = noahAssignedPinVideos.get(card.feedbackId ?? card.id);
  return pinVideo && !card.marketplace?.cover ? { ...card, pinVideo } : card;
}

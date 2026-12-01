import type { NoahAgentCard } from './noah-agent-cards';
import type { NoahPinVideo } from './noah-pin-video';

type AssignedCover = readonly [projectId: string, asset: string, sourceId: string, publicationId?: string];
const covers: readonly AssignedCover[] = [
  // fr · LTX-2.5 Multiple Subject Reference
  ['project-b7570fc8f945990a7051fbea78cc963d4af6e94a1adaa49b0451bccefc44bde7', 'b6e238aa6b7884ee4be7ec87c04a77eb', '44e2a8a95072a9e2059795e51012f091e34c981e045f79a82a1a6304c920c548', '0b0fb6c2-58a1-4ebb-a1e0-046d6cd863ba'],
  // fr-01 · modelforge-mcp
  ['project-3893bb32559e87fc2f3459577e171a4dd58bd1c66e50f60fd4191257c1b5ef67', 'bee8e176460d138cf67d3412438438da', '405f995c3d690602f14a9d1f8a79089886f82b06481dfb4789f594af7c0bb898', '73675a62-78d9-42c4-90e2-50d9e98c301a'],
  // fr-02 · @slatesvideo/mcp-server
  ['project-8894dc2e5960ca8181669f6d7f391ab2728b9475fa7cc4c50d145e7461d90354', '65bc2c007020f6ecd4d098e52197e896', '1081ede05f2b3d45325c35df016dc2d432ac4f2750b0f7112e6ac4014286ced3', '717520b6-066e-4106-baf5-7605f8ed8670'],
  // fr-03 · 1000ri-jp/atsurae
  ['project-95213343476c8c463053b79177815b62226d25ec045f5753b5e4cc46fc66864d', '526c4a3b2088d49696381945e4a0775c', 'dde3a5d10add2423ccd22ff0ad7dd50b5b4a3e8b3288c47a610a4a88de0884f9', '2daac1ff-f14d-4db6-9ec8-5d248a842c04'],
  // fr-04 · Multi-Agent AI - Chess
  ['project-38d6cf7dc9bf88da733f6a48a5e7a2d91b874671e93d3989eb3911fe510aa2bb', 'd1c51c2b4d92be0dd4b7115f52cd5a5a', 'cf5e71daede0555ac3230011761fb4fda2e8c8736c5c920ffafa9a369976a703', 'fdfe2a4c-b5dd-4791-bdf0-1353a733dce2'],
  // fr-05 · open-robotics-plugin
  ['project-a07f48eebee14071805dc546cb655185d3b33a3ac63f1c62a5ede6ba68a82a70', '6ef75db74ec96a7716f6755f84de9abf', '6ae7c630827475f4f534ef629619e981eb72213ed867597a34cae0a98274747f', 'b6256f52-20b4-40cb-a34d-b1b54c1abe59'],
  // fr-06 · aimusicvideogen-com/music-video-cli
  ['project-03ddf9fa70dd10b95e076538f4abc078e03a18886d12a07cd8d2b047a5d25626', '30baddfdf8c9375d2c2ff52be2669568', 'ed63b4f6be653e8879267492a3d15585d4a40c84844247a1bcc29da7b2f7d663', '8ac5b3a6-a71f-4166-9238-5f4d556eb8d8'],
  // fr-07 · LTX-2.5 Person and Reference
  ['project-dab21d2aa9450f0b0de30f4b1a831cbbd6e93f7e7242b350b835bc3975e45917', 'e24cc79af124cb4e74d7910be52abf98', 'c31f5ae1f535b8a78ba948a643ffa718e2a881e663fc4c73c64294c193182014', 'be34a882-e189-40a1-b330-8d02811005c3'],
  // fr-08 · genframe
  ['project-db2a3e2d07e48566f62c50c856c90081bfc5f5c1ff00f486a65a27bcdbff7080', '3cce0dbdda8aae948734d713e53462ae', '80a53241d722e623304b9354c824b37ba156744189993e47f10c7fc4a2fc4bc7', 'e587743e-fa93-49ad-9bdd-4b6a11908018'],
  // fr-09 · SoccerNarrate
  ['project-bce7d0949a09879505676da9ca84173ade78a5135fe445fc9161e5ef27f2273c', '9b9eb344b0e12266bbe73abe7a2dc8df', '59a433c807831d9765701af92cccf47f38a19d45699b120d9652234d75465cf5', '746f30b5-3c33-4f5a-ab80-4aee83449b1b'],
  // fr-10 · SpaceTimeVLM
  ['project-0f3ebe350cde5d7d4baa5b21ec8ea7e328a7536cab039146bdc11df6883bc1ac', '6c2f3237990841af4a7bc89ccfa65ccd', '4dab1ee141077f939eb0757f112013f4ed471bc30a2ab4915587dbc9ad9df958', '868ea6d0-1774-4f7c-b615-26f6e8d6366a'],
  // fr-11 · LTX Motion Studio
  ['project-8beb5a638a6717aa333618033af20726d4457ae9b2e7e29e3e14080ab9fd8517', '4f396d2520d6b044c69d9a8f06802642', '74a7f30fd8bcaf092cafbbf93523d30f9f5dea178a677911936376ce31eac517', '2ff0c81a-1b6c-4e71-8970-05c05409beeb'],
  // fr-12 · AetherWave-Studio/aetherwave-mcp
  ['project-a92f28a341a4db02d7441cb41d70719137ad8739abba0124beaed595203e9a64', 'b300d0dbd593aa7143bf7944371eaec5', '7ade3011d5a9b1151649c91dd491aeb4178d6b9878f88e1cf96af7594b26f1da', '0bafdcf2-47c7-43c5-b95d-00753b2c4724'],
  // fr-13 · ArcReel
  ['project-b98c5a1a5ddee55035cbc74efc0b7f24e5e440a746d39a8f404368c28cc4c029', '0c9eaa82059ef5a7f6ed852ef5265509', '503b7d34a8044c231ef99062da0fb6873bc8e5830bacf746ee9b2ac6185f9571', '4109c6fd-a8a4-487c-9068-be4f9ed566e0'],
  // fr-14 · @rusticstack/agent-art
  ['project-a6b3dc98054179521bb5231ebe7c950eaf16886d338f85fa5869bb91b11dc9ff', 'f20c6c1471289c614a813379b5d70914', '7a70bb430baf5a60b0011d82c5d46fc9f390857c8872b5328f56648fb86d5626', '69631c52-4abb-40d1-84dd-2ce73a53e267'],
  // fr-15 · @starreel/mcp
  ['project-3a48ae2de10e0e75610e2ae4caf288775c3d27e257d81e457d907df9d210c726', 'f55bb35ed7e5653533d7e72d15696aac', '6367723ad978ce394837448f17590494a0a4ca8e2e3163c096d3db122b4cb018', '5a0af305-93e3-4e51-a1a7-41a277800cd2'],
  // fr-16 · LTX-2.5 Motion and Sound
  ['project-f4ff3a65f24783316c93a618647f123d2618ff7b8df042e473d262c0fc2184fe', '708a0fc366f47db42ca6c41e51f884bf', '4b0949d3f9b8efa313cd6be482acc7e663120e515c543ef403aacce4773d50b5'],
];

const mediaRoot = '/noah/assigned-clips';
const communityUrl = 'https://higgsfield.ai/seedance-2-community';

export const noahAssignedPinVideos: ReadonlyMap<string, NoahPinVideo> = new Map(
  covers.map(([projectId, asset, sourceId, publicationId]) => [projectId, {
    url: `${mediaRoot}/${asset}.mp4`,
    poster: `${mediaRoot}/${asset}.jpg`,
    gif: `${mediaRoot}/${asset}.gif`,
    width: 576,
    height: 324,
    seconds: 6,
    source: 'higgsfield',
    sourceId: `seedance-2-0-${sourceId}`,
    sourceUrl: publicationId ? `https://higgsfield.ai/publications/${publicationId}` : communityUrl,
    ai: true,
  }]),
);

export function withNoahAssignedPinVideo<T extends Pick<NoahAgentCard, 'id' | 'feedbackId' | 'marketplace' | 'pinVideo'>>(card: T): T {
  const pinVideo = noahAssignedPinVideos.get(card.feedbackId ?? card.id);
  return pinVideo && !card.marketplace?.cover ? { ...card, pinVideo } : card;
}

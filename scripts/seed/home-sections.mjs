// Fields for the home page layout (all editable in Shopify admin → Content → Metaobjects):
//   Campaign      → "Second hero video"  (right-hand oval; falls back to the collection's first promo video)
//   Product feed  → "Featured pieces"    (two products for the Featured pieces section)
//                 → "Featured pieces video" (background of that section)
//   NODE_USE_ENV_PROXY=1 node scripts/seed/home-sections.mjs
import {gql} from './admin.mjs';

const videoId = (key) =>
  gql(`query($q: String!) { files(first: 1, query: $q) { nodes { id } } }`, {q: `filename:terribelle-${key}.mp4`}).files.nodes[0]?.id;
const productId = (h) => gql(`query($h: String!) { productByIdentifier(identifier: {handle: $h}) { id } }`, {h}).productByIdentifier?.id;

function addFields(type, fields) {
  const def = gql(`query($t: String!) { metaobjectDefinitionByType(type: $t) { id fieldDefinitions { key } } }`, {t: type}).metaobjectDefinitionByType;
  const ops = fields.filter((f) => !def.fieldDefinitions.some((d) => d.key === f.key)).map((f) => ({create: f}));
  if (!ops.length) return;
  gql(`mutation($id: ID!, $d: MetaobjectDefinitionUpdateInput!) { metaobjectDefinitionUpdate(id: $id, definition: $d) { metaobjectDefinition { id } userErrors { field message } } }`, {id: def.id, d: {fieldDefinitions: ops}});
  console.log(`• ${type}: added ${ops.map((o) => o.create.key).join(', ')}`);
}

const VIDEO = [{name: 'file_type_options', value: JSON.stringify(['Video'])}];
addFields('campaign', [{key: 'video_secondary', name: 'Second hero video', type: 'file_reference', validations: VIDEO, description: 'Right-hand oval on laptops.'}]);
addFields('product_feed', [
  {key: 'featured_pieces', name: 'Featured pieces', type: 'list.product_reference', description: 'Two pieces shown in the Featured pieces section.'},
  {key: 'featured_video', name: 'Featured pieces video', type: 'file_reference', validations: VIDEO, description: 'Background video of the Featured pieces section.'},
]);

const ball = gql(`{ metaobjectByHandle(handle: {type: "campaign", handle: "terribelle-of-the-ball"}) { id } }`).metaobjectByHandle;
gql(`mutation($id: ID!, $m: MetaobjectUpdateInput!) { metaobjectUpdate(id: $id, metaobject: $m) { metaobject { id } userErrors { field message } } }`, {
  id: ball.id,
  m: {fields: [{key: 'video_secondary', value: videoId('ball-ceremony')}]},
});
const feed = gql(`{ metaobjectByHandle(handle: {type: "product_feed", handle: "main"}) { id } }`).metaobjectByHandle;
gql(`mutation($id: ID!, $m: MetaobjectUpdateInput!) { metaobjectUpdate(id: $id, metaobject: $m) { metaobject { id } userErrors { field message } } }`, {
  id: feed.id,
  m: {fields: [
    {key: 'featured_pieces', value: JSON.stringify([productId('odette-gown'), productId('josephine-corset')])},
    {key: 'featured_video', value: videoId('ball-dancer')},
  ]},
});
console.log('• campaign second video + featured pieces/video set');

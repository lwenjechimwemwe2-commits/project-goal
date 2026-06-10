const adjectives = ['bright','quick','clever','brave','calm','bold','keen','swift','smart','fresh'];
const nouns = ['tiger','eagle','river','forest','spark','comet','voyage','harbor','atlas','falcon'];

function pick(arr){ return arr[Math.floor(Math.random()*arr.length)]; }

function generateSlug(){
  const a = pick(adjectives);
  const n = pick(nouns);
  const num = Math.floor(Math.random()*90)+10; // two-digit
  return `${a}-${n}-${num}`;
}

module.exports = { generateSlug };

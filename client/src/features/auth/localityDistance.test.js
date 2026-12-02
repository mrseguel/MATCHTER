import test from 'node:test'
import assert from 'node:assert/strict'
import {ARAUCANIA_CITIES} from './araucaniaCities.js'
import {LOCALITY_POINTS} from './localityPoints.js'
import {referenceLocality,localityDistance,distanceLabel,withinRadius} from './localityDistance.js'
test('all approved Araucanía settlements have finite reference points within the region',()=>{
 assert.equal(Object.keys(LOCALITY_POINTS).length,52)
 for(const city of ARAUCANIA_CITIES){assert.equal(referenceLocality(city),city);const [lat,lon]=LOCALITY_POINTS[city];assert.ok(lat>=-40&&lat<=-37.5&&lon>=-73.6&&lon<=-70.8)}
})
test('distance is symmetric, approximate, and uses public localities not device or personal coordinates',()=>{
 const km=localityDistance('Temuco','Labranza')
 assert.ok(km>13&&km<15)
 assert.equal(km,localityDistance('Labranza','Temuco'))
 assert.equal(referenceLocality('  Pitrufquen '),'Pitrufquén')
 assert.equal(localityDistance('Temuco','Temuco'),0)
 assert.equal(localityDistance('Temuco',''),null)
 assert.equal(localityDistance('Temuco','calle privada 123'),null)
 assert.equal(localityDistance('Temuco',[1,2]),null)
 assert.equal(referenceLocality('__proto__'),null)
})
test('approved wording, no fictitious zero distance for missing locality, radius respects actual km',()=>{
 assert.equal(distanceLabel(12),'A 12 km de ti')
 assert.equal(distanceLabel(0),'En tu localidad')
 assert.equal(distanceLabel(null),'')
 assert.equal(distanceLabel(.7),'A menos de 1 km de ti')
 assert.equal(withinRadius('Temuco','Labranza',10),false)
 assert.equal(withinRadius('Temuco','Labranza',15),true)
 assert.equal(withinRadius('Temuco','',15),false)
 assert.equal(withinRadius('Temuco','',null),true)
 assert.equal(withinRadius(null,'Labranza',5),true)
})

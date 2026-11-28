import test from 'node:test'
import assert from 'node:assert/strict'
import {showProviderIntro,providerRoles,benefits} from './providerBenefitsPolicy.js'
test('all provider roles see the introduction, client and unknown roles do not',()=>{for(const role of providerRoles)assert.equal(showProviderIntro({role}),true);for(const role of ['Cliente','Administrador','Inspector','Mediador','Otro'])assert.equal(showProviderIntro({role}),false)})
test('demo provider side is explicit; unknown and client never see it',()=>{assert.equal(showProviderIntro({side:'provider'}),true);assert.equal(showProviderIntro({side:'client'}),false);assert.equal(showProviderIntro(),false)})
test('already signed, notary and continued flows skip introductory step',()=>{for(const flag of ['signed','notaryOnly','seen'])assert.equal(showProviderIntro({role:'Empresa',[flag]:true}),false)})
test('benefits state contractual evidence rather than guaranteed collection',()=>{assert.equal(benefits.length,4);assert.ok(!/garantizamos|pago garantizado/i.test(JSON.stringify(benefits)))})

import {selfTest as probeTest,probeMercadoPago} from './mercadopago-sandbox-probe.mjs'
import {selfTest as ordersTest,createTestOrder} from './mercadopago-orders-qa.mjs'
try {
 await probeTest()
 await ordersTest()
 if(process.env.VERCEL_ENV==='preview'&&process.env.VERCEL_GIT_COMMIT_REF==='feat/mercadopago-connectivity-qa'){
  const token=process.env.MERCADOPAGO_TEST_ACCESS_TOKEN??process.env.MERCADOPAGOTESTACCESSTOKEN
  const probe=await probeMercadoPago({token})
  console.log('MERCADOPAGO_PROBE_RESULT '+JSON.stringify(probe))
  if(probe.status!=='authenticated_mode_unconfirmed')throw Error('probe failed')
  const order=await createTestOrder({env:{...process.env,MATCHTER_MP_QA_CONFIRMED:'yes'}})
  console.log('MP_ORDERS_QA_RESULT '+JSON.stringify(order))
  if(order.status!=='test_order_created')throw Error('order not verified')
 }
}catch{console.error('MP_QA_BUILD_FAILED');process.exitCode=1}

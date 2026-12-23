// Run from the repository root with Studio open.
const fs = require('node:fs')
const origin = 'http://127.0.0.1:5176'
const encode = name => 'data:;base64,' + fs.readFileSync('Studio/' + name).toString('base64')

async function render() {
  const response = await fetch(origin + '/studio-api/render', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      job: require('./Carol-Cabin.json'),
      midi: encode('Carol-Guide.mid'),
      image: encode('Cabin-vertical.jpg'),
      original: encode('Cabin.jpg'),
    }),
  })
  const result = await response.json()
  if (!response.ok) throw new Error(String(result))
  console.log('Studio/Library/' + result.id + '/preview.mp4')
}
render().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})

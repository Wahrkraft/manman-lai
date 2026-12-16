const fs = require('node:fs'), path = require('node:path'), os = require('node:os')
const {execFileSync} = require('node:child_process')
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'app-test-'))
try {
  fs.cpSync(path.join(__dirname, '../app'), tmp, {recursive:true})
  fs.rmSync(path.join(tmp,'dist'), {recursive:true, force:true})
  fs.copyFileSync(path.join(__dirname,'pruefung.mjs'),path.join(tmp,'pruefung.mjs'))
  for (const file of ['build.cjs', 'pruefung.mjs']) {
    console.log(file)
    execFileSync(process.execPath,[file],{cwd:tmp,stdio:'inherit'})
  }
  console.log('Alle Prüfungen bestanden.')
} finally {
  fs.rmSync(tmp,{recursive:true,force:true})
}

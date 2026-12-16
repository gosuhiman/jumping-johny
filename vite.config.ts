import { defineConfig } from 'vite'

const policy=[
  "default-src 'none'", "script-src 'self'", "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:", "connect-src 'self' data: blob:",
  "base-uri 'none'", "form-action 'none'", "object-src 'none'"
].join('; ')

export default defineConfig({
  plugins:[{
    name:'game-content-policy',
    apply:'build',
    transformIndexHtml:{
      order:'pre',
      handler(html) {
        return html.replace('<head>',`<head>\n<meta http-equiv="Content-Security-Policy" content="${policy}">`)
      }
    }
  }],
  build:{
    rolldownOptions:{
      output:{
        // Keep the large, rarely changed engine files cacheable across game updates.
        codeSplitting:{
          groups:[
            {name:'three-core',test:/three[/\\]build[/\\]three\.core\.js$/,priority:2},
            {name:'three-renderer',test:/three[/\\]build[/\\]three\.module\.js$/,priority:1}
          ]
        }
      }
    }
  }
})

// POST /api/parseResume - Parse PDF resume text (accepts file in request body)
import { NextResponse } from 'next/server';
import { authenticate } from '../../../lib/auth';

// Helper to extract resume information from text
function parseResumeText(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(l => l);
  const fullText = text.toLowerCase();
  
  let name = '';
  let title = '';
  let company = '';
  let education = '';
  
  // 1. EXTRACT EMAIL (to help identify name nearby)
  const emailMatch = text.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/);
  const email = emailMatch ? emailMatch[1] : '';
  
  // 2. EXTRACT NAME
  // Method 1: Look for proper names (2-4 capitalized words) in first 5 lines
  for (let i = 0; i < Math.min(5, lines.length); i++) {
    const line = lines[i];
    // Skip lines with emails, phones, URLs, or job titles
    if (line.match(/@|http|linkedin|github|Engineer|Developer|Manager|Director/i)) continue;
    // Look for proper names (2-4 capitalized words)
    if (line.match(/^[A-Z][a-z]+(\s+[A-Z][a-z]+){1,3}$/)) {
      name = line;
      break;
    }
  }
  
  // Method 2: If email found, look for name nearby
  if (!name && email) {
    const emailIndex = lines.findIndex(l => l.includes(email));
    if (emailIndex > 0) {
      // Check previous line
      const prevLine = lines[emailIndex - 1];
      if (prevLine.match(/^[A-Z][a-z]+(\s+[A-Z][a-z]+){1,3}$/)) {
        name = prevLine;
      }
    }
    if (!name && emailIndex !== -1) {
      // Check same line before email
      const sameLine = lines[emailIndex].split(/\s{2,}|\|/)[0].trim();
      if (sameLine.match(/^[A-Z][a-z]+(\s+[A-Z][a-z]+){1,3}$/)) {
        name = sameLine;
      }
    }
  }
  
  // Method 3: First non-empty line without special characters
  if (!name && lines.length > 0) {
    for (let i = 0; i < Math.min(3, lines.length); i++) {
      const line = lines[i];
      if (!line.match(/@|http|linkedin|github|\+?\d|Engineer|Developer/i) && line.length > 5 && line.length < 50) {
        name = line.split(/\s{2,}|\|/)[0].trim();
        if (name.match(/^[A-Z]/)) break;
      }
    }
  }
  
  // 3. EXTRACT JOB TITLE
  const titleKeywords = [
    'Full Stack', 'Full-Stack', 'Backend', 'Frontend', 'Front-end', 'Back-end',
    'Software Engineer', 'Software Developer', 'Web Developer', 'Senior', 'Lead', 'Principal',
    'Staff Engineer', 'Architect', 'Manager', 'Director', 'Designer', 'Analyst',
    'Consultant', 'Specialist', 'Head of', 'VP', 'CTO', 'CEO', 'CFO',
    'Data Scientist', 'Data Engineer', 'Data Analyst', 'DevOps', 'SRE',
    'AI Engineer', 'ML Engineer', 'Machine Learning', 'Generative AI', 'Agentic AI',
    'Product Manager', 'Project Manager', 'Scrum Master', 'Tech Lead', 'Team Lead',
    'iOS Developer', 'Android Developer', 'Mobile Developer', 'Game Developer',
    'QA Engineer', 'Test Engineer', 'Security Engineer', 'Cloud Engineer'
  ];
  
  // Search in first 15 lines
  for (let i = 0; i < Math.min(15, lines.length); i++) {
    const line = lines[i];
    // Skip name line and lines that are exactly the name
    if (line === name || line.trim() === name.trim()) continue;
    
    // Check if line contains any title keywords
    const lowerLine = line.toLowerCase();
    for (const keyword of titleKeywords) {
      if (lowerLine.includes(keyword.toLowerCase())) {
        // Extract just the title part
        const parts = line.split(/\s{3,}|\|/); // Split by multiple spaces or pipes
        for (const part of parts) {
          const partLower = part.toLowerCase();
          // Check if this part contains title keywords
          if (partLower.includes(keyword.toLowerCase()) && !part.match(/@|http|linkedin|github|\+?\d{3}/)) {
            title = part.trim();
            // Clean up extra characters
            title = title.replace(/^[^a-zA-Z]+/, '').replace(/[^a-zA-Z]+$/, '');
            break;
          }
        }
        if (title && title.length > 5 && title !== name) break;
      }
    }
    if (title && title !== name) break;
  }
  
  // 4. EXTRACT COMPANY
  const companyKeywords = [
    'LTIMindtree', "BYJU'S", 'Genpact', 'Google', 'Microsoft', 'Amazon', 'Apple',
    'Meta', 'Facebook', 'Netflix', 'Tesla', 'Oracle', 'IBM', 'Accenture',
    'Infosys', 'Wipro', 'TCS', 'Tata Consultancy', 'Cognizant', 'Capgemini',
    'Deloitte', 'PwC', 'EY', 'KPMG', 'SAP', 'Adobe', 'Salesforce', 'Intel',
    'Cisco', 'HP', 'Dell', 'VMware', 'Uber', 'Lyft', 'Airbnb', 'Twitter',
    'LinkedIn', 'Spotify', 'Slack', 'Zoom', 'Shopify', 'Square', 'PayPal',
    'Stripe', 'Goldman Sachs', 'JPMorgan', 'Morgan Stanley', 'Citi', 'Bank of America'
  ];
  
  // First, look in EXPERIENCE section
  const expIndex = lines.findIndex(l => 
    l.match(/PROFESSIONAL\s+EXPERIENCE|WORK\s+EXPERIENCE|^EXPERIENCE$/i)
  );
  
  if (expIndex !== -1) {
    // Search next 15 lines after EXPERIENCE header
    for (let i = expIndex + 1; i < Math.min(expIndex + 15, lines.length); i++) {
      const line = lines[i];
      
      // Pattern 1: Company between pipes (| Company Name |)
      const pipeMatch = line.match(/\|\s*([A-Za-z][A-Za-z\s&.,'()-]+?)\s*\|/);
      if (pipeMatch && !pipeMatch[1].match(/Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|\d{4}/i)) {
        company = pipeMatch[1].trim();
        break;
      }
      
      // Pattern 2: Known company names
      for (const comp of companyKeywords) {
        if (line.includes(comp)) {
          company = comp;
          break;
        }
      }
      if (company) break;
      
      // Pattern 3: Company suffixes (Inc., LLC, Corp., etc.)
      const suffixMatch = line.match(/([A-Za-z][A-Za-z\s&.,'()-]{2,50}?)\s+(Inc\.|LLC|Corp\.|Ltd\.|Corporation|Company|Technologies|Solutions|Group|Pvt\.?|Limited)/i);
      if (suffixMatch && !line.match(/Engineer|Developer|Manager/i)) {
        company = (suffixMatch[1] + ' ' + suffixMatch[2]).trim();
        break;
      }
    }
  }
  
  // If still no company, search entire document for known companies
  if (!company) {
    for (const comp of companyKeywords) {
      if (fullText.includes(comp.toLowerCase())) {
        company = comp;
        break;
      }
    }
  }
  
  // 5. EXTRACT EDUCATION
  const eduKeywords = [
    'Master of Science', 'Master of Arts', 'Master of Engineering', 'Master of Technology',
    'Bachelor of Science', 'Bachelor of Arts', 'Bachelor of Engineering', 'Bachelor of Technology',
    'M.S.', 'M.A.', 'M.Eng', 'M.Tech', 'MBA', 'M.B.A.', 'PhD', 'Ph.D.',
    'B.S.', 'B.A.', 'B.Eng', 'B.Tech', 'B.E.'
  ];
  
  // First, look in EDUCATION section
  const eduIndex = lines.findIndex(l => 
    l.match(/^EDUCATION$/i) || l.match(/ACADEMIC|QUALIFICATIONS/i)
  );
  
  if (eduIndex !== -1) {
    // Get next 10 lines after EDUCATION header
    for (let i = eduIndex + 1; i < Math.min(eduIndex + 10, lines.length); i++) {
      const line = lines[i];
      // Skip very long lines (likely the whole text was joined)
      if (line.length > 500) continue;
      
      for (const keyword of eduKeywords) {
        if (line.includes(keyword)) {
          education = line;
          break;
        }
      }
      if (education && education.length < 500) break;
    }
  }
  
  // If no education in section or it's too long, search entire document
  if (!education || education.length > 500) {
    education = '';
    for (const line of lines) {
      // Skip very long lines
      if (line.length > 500) continue;
      
      for (const keyword of eduKeywords) {
        if (line.includes(keyword)) {
          education = line;
          break;
        }
      }
      if (education && education.length < 500) break;
    }
  }
  
  return { name, title, company, education };
}


export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request) {
  const userData = authenticate(request);
  
  if (!userData) {
    return NextResponse.json(
      { error: 'Authentication required' },
      { status: 401 }
    );
  }
  
  try {
    const formData = await request.formData();
    const text = formData.get('text');
    
    if (!text) {
      return NextResponse.json(
        { error: 'No text provided' },
        { status: 400 }
      );
    }
    
    console.log('Received extracted text from client, length:', text.length);
    console.log('First 300 chars:', text.substring(0, 300));
    
    // Parse the already-extracted text from client-side pdf.js
    const extracted = parseResumeText(text);
    
    console.log('Extracted data:', JSON.stringify(extracted, null, 2));
    
    return NextResponse.json({
      text: text,
      extracted
    });
  } catch (error) {
    console.error('Parse PDF error:', error);
    console.error('Error stack:', error.stack);
    return NextResponse.json(
      { error: 'Failed to parse PDF', details: error.message },
      { status: 500 }
    );
  }
}

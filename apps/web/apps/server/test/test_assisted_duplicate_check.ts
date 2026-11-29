import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
import { checkDuplicateFace } from '../services/duplicateFaceService';

async function testDuplicateCheck() {
  console.log('--- Testing checkDuplicateFace integration ---');

  // Accept test image path via CLI argument or TEST_FACE_IMAGE_PATH env var (never stored in repo)
  const testFile = process.argv[2] || process.env.TEST_FACE_IMAGE_PATH;
  if (!testFile || !fs.existsSync(testFile)) {
    console.log('Provide a local face image path via CLI arg or TEST_FACE_IMAGE_PATH');
    return;
  }

  console.log('Testing with image:', path.basename(testFile));
  const imgBuffer = fs.readFileSync(testFile);
  const base64 = `data:image/jpeg;base64,${imgBuffer.toString('base64')}`;

  const result = await checkDuplicateFace(base64);
  console.log('checkDuplicateFace Result:', {
    isDuplicate: result.isDuplicate,
    matchedResident: result.matchedResident,
    similarity: result.similarity,
    totalCompared: result.totalCompared,
    processingTime: result.processingTime,
  });

  console.log('--- Test Completed Successfully ---');
}

testDuplicateCheck().catch(console.error);

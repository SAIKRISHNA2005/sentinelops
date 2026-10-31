/**
 * Declarative Agent Skills Loader & Invariant Validator
 * Traceability: Spec Appendix O.4, Task 5
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import fs from 'node:fs';
import path from 'node:path';

export interface AgentSkillManifest {
  name: string;
  description: string;
  directory: string;
  hasSkillDoc: boolean;
  hasInputSchema: boolean;
  hasExpectedEvidence: boolean;
  version: string;
}

export class AgentSkillsLoader {
  private readonly skillsDir: string;
  private readonly skills = new Map<string, AgentSkillManifest>();

  constructor(skillsDir?: string) {
    this.skillsDir = skillsDir || path.resolve(process.cwd(), 'agent-skills');
  }

  public loadAndValidateSkills(): AgentSkillManifest[] {
    if (!fs.existsSync(this.skillsDir)) {
      return [];
    }

    const entries = fs.readdirSync(this.skillsDir, { withFileTypes: true });
    const manifests: AgentSkillManifest[] = [];

    for (const entry of entries) {
      if (!entry.isDirectory()) continue;

      const skillPath = path.join(this.skillsDir, entry.name);
      const skillDocPath = path.join(skillPath, 'SKILL.md');
      const inputSchemaPath = path.join(skillPath, 'input.schema.json');
      const expectedEvidencePath = path.join(skillPath, 'expected-evidence.json');

      const hasSkillDoc = fs.existsSync(skillDocPath);
      const hasInputSchema = fs.existsSync(inputSchemaPath);
      const hasExpectedEvidence = fs.existsSync(expectedEvidencePath);

      if (!hasSkillDoc) {
        throw new Error(`[Skill Invariant Violation] Skill directory "${entry.name}" missing required SKILL.md`);
      }

      // Validate JSON syntax of schemas
      if (hasInputSchema) {
        try {
          JSON.parse(fs.readFileSync(inputSchemaPath, 'utf-8'));
        } catch {
          throw new Error(`[Skill Invariant Violation] Invalid JSON in "${inputSchemaPath}"`);
        }
      }

      if (hasExpectedEvidence) {
        try {
          JSON.parse(fs.readFileSync(expectedEvidencePath, 'utf-8'));
        } catch {
          throw new Error(`[Skill Invariant Violation] Invalid JSON in "${expectedEvidencePath}"`);
        }
      }

      const manifest: AgentSkillManifest = {
        name: entry.name,
        description: `Declarative investigation skill for ${entry.name}`,
        directory: skillPath,
        hasSkillDoc,
        hasInputSchema,
        hasExpectedEvidence,
        version: '1.0.0',
      };

      this.skills.set(manifest.name, manifest);
      manifests.push(manifest);
    }

    return manifests;
  }

  public getSkill(name: string): AgentSkillManifest | undefined {
    return this.skills.get(name);
  }
}


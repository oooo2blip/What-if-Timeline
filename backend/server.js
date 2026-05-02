const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { v4: uuidv4 } = require('uuid');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(bodyParser.json());

function getTimestamp() {
  return new Date().toISOString();
}

function getTagsForEntity(entityId, tagTable, entityIdColumn) {
  const tags = db.prepare(`
    SELECT t.id, t.name, t.color 
    FROM tags t 
    JOIN ${tagTable} nt ON t.id = nt.tag_id 
    WHERE nt.${entityIdColumn} = ?
  `).all(entityId);
  return tags;
}

function getBranchesWithTags(nodeId, parentBranchId = null) {
  const branches = db.prepare(`
    SELECT * FROM branches 
    WHERE node_id = ? AND parent_branch_id IS ?
    ORDER BY order_index, created_at
  `).all(nodeId, parentBranchId);

  for (const branch of branches) {
    branch.tags = getTagsForEntity(branch.id, 'branch_tags', 'branch_id');
    branch.children = getBranchesWithTags(nodeId, branch.id);
  }

  return branches;
}

function getBranchById(branchId) {
  const branch = db.prepare('SELECT * FROM branches WHERE id = ?').get(branchId);
  if (!branch) return null;
  
  branch.tags = getTagsForEntity(branch.id, 'branch_tags', 'branch_id');
  branch.children = getBranchesWithTags(branch.node_id, branch.id);
  
  return branch;
}

app.get('/api/nodes', (req, res) => {
  try {
    const nodes = db.prepare('SELECT * FROM nodes ORDER BY date').all();
    
    for (const node of nodes) {
      node.tags = getTagsForEntity(node.id, 'node_tags', 'node_id');
      node.branches = getBranchesWithTags(node.id, null);
    }
    
    res.json(nodes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/nodes/:id', (req, res) => {
  try {
    const node = db.prepare('SELECT * FROM nodes WHERE id = ?').get(req.params.id);
    if (!node) {
      return res.status(404).json({ error: '节点不存在' });
    }
    
    node.tags = getTagsForEntity(node.id, 'node_tags', 'node_id');
    node.branches = getBranchesWithTags(node.id, null);
    
    res.json(node);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/nodes', (req, res) => {
  const { title, content, date, tags = [] } = req.body;
  
  if (!title || !date) {
    return res.status(400).json({ error: '标题和日期为必填项' });
  }

  const id = uuidv4();
  const now = getTimestamp();

  try {
    db.prepare(
      'INSERT INTO nodes (id, title, content, date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(id, title, content, date, now, now);

    for (const tagName of tags) {
      let tag = db.prepare('SELECT * FROM tags WHERE name = ?').get(tagName);
      if (!tag) {
        const tagId = uuidv4();
        db.prepare('INSERT INTO tags (id, name) VALUES (?, ?)').run(tagId, tagName);
        tag = { id: tagId };
      }
      db.prepare('INSERT INTO node_tags (node_id, tag_id) VALUES (?, ?)').run(id, tag.id);
    }

    const newNode = db.prepare('SELECT * FROM nodes WHERE id = ?').get(id);
    newNode.tags = getTagsForEntity(id, 'node_tags', 'node_id');
    newNode.branches = [];
    
    res.status(201).json(newNode);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/nodes/:id', (req, res) => {
  const { title, content, date, tags } = req.body;
  const nodeId = req.params.id;

  try {
    const node = db.prepare('SELECT * FROM nodes WHERE id = ?').get(nodeId);
    if (!node) {
      return res.status(404).json({ error: '节点不存在' });
    }

    const now = getTimestamp();
    const updates = [];
    const values = [];

    if (title !== undefined) {
      updates.push('title = ?');
      values.push(title);
    }
    if (content !== undefined) {
      updates.push('content = ?');
      values.push(content);
    }
    if (date !== undefined) {
      updates.push('date = ?');
      values.push(date);
    }
    
    if (updates.length > 0) {
      updates.push('updated_at = ?');
      values.push(now, nodeId);
      db.prepare(`UPDATE nodes SET ${updates.join(', ')} WHERE id = ?`).run(...values);
    }

    if (tags !== undefined) {
      db.prepare('DELETE FROM node_tags WHERE node_id = ?').run(nodeId);
      
      for (const tagName of tags) {
        let tag = db.prepare('SELECT * FROM tags WHERE name = ?').get(tagName);
        if (!tag) {
          const tagId = uuidv4();
          db.prepare('INSERT INTO tags (id, name) VALUES (?, ?)').run(tagId, tagName);
          tag = { id: tagId };
        }
        db.prepare('INSERT INTO node_tags (node_id, tag_id) VALUES (?, ?)').run(nodeId, tag.id);
      }
    }

    const updatedNode = db.prepare('SELECT * FROM nodes WHERE id = ?').get(nodeId);
    updatedNode.tags = getTagsForEntity(nodeId, 'node_tags', 'node_id');
    updatedNode.branches = getBranchesWithTags(nodeId, null);
    
    res.json(updatedNode);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/nodes/:id', (req, res) => {
  const nodeId = req.params.id;

  try {
    const node = db.prepare('SELECT * FROM nodes WHERE id = ?').get(nodeId);
    if (!node) {
      return res.status(404).json({ error: '节点不存在' });
    }

    db.prepare('DELETE FROM node_tags WHERE node_id = ?').run(nodeId);
    db.prepare('DELETE FROM branch_tags WHERE branch_id IN (SELECT id FROM branches WHERE node_id = ?)').run(nodeId);
    db.prepare('DELETE FROM branches WHERE node_id = ?').run(nodeId);
    db.prepare('DELETE FROM nodes WHERE id = ?').run(nodeId);

    res.json({ message: '节点已删除', id: nodeId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/nodes/:nodeId/branches', (req, res) => {
  try {
    const nodeId = req.params.nodeId;
    const branches = getBranchesWithTags(nodeId, null);
    res.json(branches);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/branches/:id', (req, res) => {
  try {
    const branch = db.prepare('SELECT * FROM branches WHERE id = ?').get(req.params.id);
    if (!branch) {
      return res.status(404).json({ error: '分支不存在' });
    }
    
    branch.tags = getTagsForEntity(branch.id, 'branch_tags', 'branch_id');
    branch.children = getBranchesWithTags(branch.node_id, branch.id);
    
    res.json(branch);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/nodes/:nodeId/branches', (req, res) => {
  const { title, content, parentBranchId, tags = [] } = req.body;
  const nodeId = req.params.nodeId;

  if (!title) {
    return res.status(400).json({ error: '标题为必填项' });
  }

  try {
    const node = db.prepare('SELECT * FROM nodes WHERE id = ?').get(nodeId);
    if (!node) {
      return res.status(404).json({ error: '节点不存在' });
    }

    if (parentBranchId) {
      const parentBranch = db.prepare('SELECT * FROM branches WHERE id = ?').get(parentBranchId);
      if (!parentBranch) {
        return res.status(404).json({ error: '父分支不存在' });
      }
    }

    const id = uuidv4();
    const now = getTimestamp();

    db.prepare(
      'INSERT INTO branches (id, node_id, parent_branch_id, title, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(id, nodeId, parentBranchId, title, content, now, now);

    for (const tagName of tags) {
      let tag = db.prepare('SELECT * FROM tags WHERE name = ?').get(tagName);
      if (!tag) {
        const tagId = uuidv4();
        db.prepare('INSERT INTO tags (id, name) VALUES (?, ?)').run(tagId, tagName);
        tag = { id: tagId };
      }
      db.prepare('INSERT INTO branch_tags (branch_id, tag_id) VALUES (?, ?)').run(id, tag.id);
    }

    const newBranch = db.prepare('SELECT * FROM branches WHERE id = ?').get(id);
    newBranch.tags = getTagsForEntity(id, 'branch_tags', 'branch_id');
    newBranch.children = [];
    
    res.status(201).json(newBranch);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/branches/:id', (req, res) => {
  const { title, content, tags } = req.body;
  const branchId = req.params.id;

  try {
    const branch = db.prepare('SELECT * FROM branches WHERE id = ?').get(branchId);
    if (!branch) {
      return res.status(404).json({ error: '分支不存在' });
    }

    const now = getTimestamp();
    const updates = [];
    const values = [];

    if (title !== undefined) {
      updates.push('title = ?');
      values.push(title);
    }
    if (content !== undefined) {
      updates.push('content = ?');
      values.push(content);
    }
    
    if (updates.length > 0) {
      updates.push('updated_at = ?');
      values.push(now, branchId);
      db.prepare(`UPDATE branches SET ${updates.join(', ')} WHERE id = ?`).run(...values);
    }

    if (tags !== undefined) {
      db.prepare('DELETE FROM branch_tags WHERE branch_id = ?').run(branchId);
      
      for (const tagName of tags) {
        let tag = db.prepare('SELECT * FROM tags WHERE name = ?').get(tagName);
        if (!tag) {
          const tagId = uuidv4();
          db.prepare('INSERT INTO tags (id, name) VALUES (?, ?)').run(tagId, tagName);
          tag = { id: tagId };
        }
        db.prepare('INSERT INTO branch_tags (branch_id, tag_id) VALUES (?, ?)').run(branchId, tag.id);
      }
    }

    const updatedBranch = db.prepare('SELECT * FROM branches WHERE id = ?').get(branchId);
    updatedBranch.tags = getTagsForEntity(branchId, 'branch_tags', 'branch_id');
    updatedBranch.children = getBranchesWithTags(updatedBranch.node_id, branchId);
    
    res.json(updatedBranch);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/branches/:id', (req, res) => {
  const branchId = req.params.id;

  try {
    const branch = db.prepare('SELECT * FROM branches WHERE id = ?').get(branchId);
    if (!branch) {
      return res.status(404).json({ error: '分支不存在' });
    }

    function deleteBranchTree(id) {
      const children = db.prepare('SELECT id FROM branches WHERE parent_branch_id = ?').all(id);
      for (const child of children) {
        deleteBranchTree(child.id);
      }
      db.prepare('DELETE FROM branch_tags WHERE branch_id = ?').run(id);
      db.prepare('DELETE FROM branches WHERE id = ?').run(id);
    }

    deleteBranchTree(branchId);

    res.json({ message: '分支已删除', id: branchId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/tags', (req, res) => {
  try {
    const tags = db.prepare('SELECT * FROM tags').all();
    res.json(tags);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/search', (req, res) => {
  const { keyword, tag } = req.query;

  try {
    let nodes = [];
    let branches = [];

    if (keyword) {
      const searchPattern = `%${keyword}%`;
      
      nodes = db.prepare(`
        SELECT * FROM nodes 
        WHERE title LIKE ? OR content LIKE ?
      `).all(searchPattern, searchPattern);

      for (const node of nodes) {
        node.tags = getTagsForEntity(node.id, 'node_tags', 'node_id');
      }

      branches = db.prepare(`
        SELECT * FROM branches 
        WHERE title LIKE ? OR content LIKE ?
      `).all(searchPattern, searchPattern);

      for (const branch of branches) {
        branch.tags = getTagsForEntity(branch.id, 'branch_tags', 'branch_id');
      }
    } else if (tag) {
      nodes = db.prepare(`
        SELECT n.* FROM nodes n
        JOIN node_tags nt ON n.id = nt.node_id
        JOIN tags t ON nt.tag_id = t.id
        WHERE t.name = ?
      `).all(tag);

      for (const node of nodes) {
        node.tags = getTagsForEntity(node.id, 'node_tags', 'node_id');
      }

      branches = db.prepare(`
        SELECT b.* FROM branches b
        JOIN branch_tags bt ON b.id = bt.branch_id
        JOIN tags t ON bt.tag_id = t.id
        WHERE t.name = ?
      `).all(tag);

      for (const branch of branches) {
        branch.tags = getTagsForEntity(branch.id, 'branch_tags', 'branch_id');
      }
    }

    res.json({ nodes, branches });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/nodes/:id/key-node', (req, res) => {
  const nodeId = req.params.id;
  const { is_key_node } = req.body;

  try {
    const node = db.prepare('SELECT * FROM nodes WHERE id = ?').get(nodeId);
    if (!node) {
      return res.status(404).json({ error: '节点不存在' });
    }

    const now = getTimestamp();
    db.prepare('UPDATE nodes SET is_key_node = ?, updated_at = ? WHERE id = ?').run(
      is_key_node ? 1 : 0,
      now,
      nodeId
    );

    const updatedNode = db.prepare('SELECT * FROM nodes WHERE id = ?').get(nodeId);
    updatedNode.tags = getTagsForEntity(nodeId, 'node_tags', 'node_id');
    updatedNode.branches = getBranchesWithTags(nodeId, null);
    
    res.json(updatedNode);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/branches/:id/rating', (req, res) => {
  const branchId = req.params.id;
  const { satisfaction, regret, difficulty } = req.body;

  try {
    const branch = db.prepare('SELECT * FROM branches WHERE id = ?').get(branchId);
    if (!branch) {
      return res.status(404).json({ error: '分支不存在' });
    }

    const now = getTimestamp();
    const updates = [];
    const values = [];

    if (satisfaction !== undefined) {
      updates.push('satisfaction = ?');
      values.push(satisfaction);
    }
    if (regret !== undefined) {
      updates.push('regret = ?');
      values.push(regret);
    }
    if (difficulty !== undefined) {
      updates.push('difficulty = ?');
      values.push(difficulty);
    }

    if (updates.length > 0) {
      updates.push('updated_at = ?');
      values.push(now, branchId);
      db.prepare(`UPDATE branches SET ${updates.join(', ')} WHERE id = ?`).run(...values);
    }

    const updatedBranch = getBranchById(branchId);
    res.json(updatedBranch);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/paths', (req, res) => {
  try {
    const paths = db.prepare('SELECT * FROM paths ORDER BY created_at').all();
    
    for (const path of paths) {
      const pathBranches = db.prepare(`
        SELECT pb.branch_id, pb.order_index 
        FROM path_branches pb 
        WHERE pb.path_id = ? 
        ORDER BY pb.order_index
      `).all(path.id);
      
      path.branches = pathBranches.map(pb => {
        const branch = getBranchById(pb.branch_id);
        return { ...branch, order_index: pb.order_index };
      });
    }
    
    res.json(paths);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/paths/:id', (req, res) => {
  try {
    const pathId = req.params.id;
    const path = db.prepare('SELECT * FROM paths WHERE id = ?').get(pathId);
    
    if (!path) {
      return res.status(404).json({ error: '路径不存在' });
    }
    
    const pathBranches = db.prepare(`
      SELECT pb.branch_id, pb.order_index 
      FROM path_branches pb 
      WHERE pb.path_id = ? 
      ORDER BY pb.order_index
    `).all(pathId);
    
    path.branches = pathBranches.map(pb => {
      const branch = getBranchById(pb.branch_id);
      return { ...branch, order_index: pb.order_index };
    });
    
    res.json(path);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/paths', (req, res) => {
  const { name, description, branchIds = [] } = req.body;
  
  if (!name) {
    return res.status(400).json({ error: '路径名称为必填项' });
  }

  try {
    const pathId = uuidv4();
    const now = getTimestamp();

    db.prepare(
      'INSERT INTO paths (id, name, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?)'
    ).run(pathId, name, description, now, now);

    for (let i = 0; i < branchIds.length; i++) {
      const pbId = uuidv4();
      db.prepare(
        'INSERT INTO path_branches (id, path_id, branch_id, order_index) VALUES (?, ?, ?, ?)'
      ).run(pbId, pathId, branchIds[i], i);
    }

    const newPath = db.prepare('SELECT * FROM paths WHERE id = ?').get(pathId);
    const pathBranches = db.prepare(`
      SELECT pb.branch_id, pb.order_index 
      FROM path_branches pb 
      WHERE pb.path_id = ? 
      ORDER BY pb.order_index
    `).all(pathId);
    
    newPath.branches = pathBranches.map(pb => {
      const branch = getBranchById(pb.branch_id);
      return { ...branch, order_index: pb.order_index };
    });
    
    res.status(201).json(newPath);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/paths/:id', (req, res) => {
  const pathId = req.params.id;
  const { name, description, branchIds } = req.body;

  try {
    const path = db.prepare('SELECT * FROM paths WHERE id = ?').get(pathId);
    if (!path) {
      return res.status(404).json({ error: '路径不存在' });
    }

    const now = getTimestamp();
    const updates = [];
    const values = [];

    if (name !== undefined) {
      updates.push('name = ?');
      values.push(name);
    }
    if (description !== undefined) {
      updates.push('description = ?');
      values.push(description);
    }

    if (updates.length > 0) {
      updates.push('updated_at = ?');
      values.push(now, pathId);
      db.prepare(`UPDATE paths SET ${updates.join(', ')} WHERE id = ?`).run(...values);
    }

    if (branchIds !== undefined) {
      db.prepare('DELETE FROM path_branches WHERE path_id = ?').run(pathId);
      
      for (let i = 0; i < branchIds.length; i++) {
        const pbId = uuidv4();
        db.prepare(
          'INSERT INTO path_branches (id, path_id, branch_id, order_index) VALUES (?, ?, ?, ?)'
        ).run(pbId, pathId, branchIds[i], i);
      }
    }

    const updatedPath = db.prepare('SELECT * FROM paths WHERE id = ?').get(pathId);
    const pathBranches = db.prepare(`
      SELECT pb.branch_id, pb.order_index 
      FROM path_branches pb 
      WHERE pb.path_id = ? 
      ORDER BY pb.order_index
    `).all(pathId);
    
    updatedPath.branches = pathBranches.map(pb => {
      const branch = getBranchById(pb.branch_id);
      return { ...branch, order_index: pb.order_index };
    });
    
    res.json(updatedPath);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/paths/:id', (req, res) => {
  const pathId = req.params.id;

  try {
    const path = db.prepare('SELECT * FROM paths WHERE id = ?').get(pathId);
    if (!path) {
      return res.status(404).json({ error: '路径不存在' });
    }

    db.prepare('DELETE FROM path_branches WHERE path_id = ?').run(pathId);
    db.prepare('DELETE FROM paths WHERE id = ?').run(pathId);

    res.json({ message: '路径已删除', id: pathId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/paths/compare/:path1Id/:path2Id', (req, res) => {
  try {
    const { path1Id, path2Id } = req.params;
    
    const path1 = db.prepare('SELECT * FROM paths WHERE id = ?').get(path1Id);
    const path2 = db.prepare('SELECT * FROM paths WHERE id = ?').get(path2Id);
    
    if (!path1 || !path2) {
      return res.status(404).json({ error: '路径不存在' });
    }

    const path1Branches = db.prepare(`
      SELECT pb.branch_id, pb.order_index 
      FROM path_branches pb 
      WHERE pb.path_id = ? 
      ORDER BY pb.order_index
    `).all(path1Id);

    const path2Branches = db.prepare(`
      SELECT pb.branch_id, pb.order_index 
      FROM path_branches pb 
      WHERE pb.path_id = ? 
      ORDER BY pb.order_index
    `).all(path2Id);

    const path1BranchIds = path1Branches.map(pb => pb.branch_id);
    const path2BranchIds = path2Branches.map(pb => pb.branch_id);

    const getBranchRatings = (branchIds) => {
      return branchIds.map(id => {
        const branch = db.prepare('SELECT satisfaction, regret, difficulty FROM branches WHERE id = ?').get(id);
        return branch || {};
      });
    };

    const path1Ratings = getBranchRatings(path1BranchIds);
    const path2Ratings = getBranchRatings(path2BranchIds);

    const calculateAverage = (ratings, field) => {
      const values = ratings.filter(r => r[field] !== null && r[field] !== undefined).map(r => r[field]);
      if (values.length === 0) return null;
      return values.reduce((a, b) => a + b, 0) / values.length;
    };

    const getNodeIdsFromBranches = (branchIds) => {
      const nodeIds = new Set();
      for (const branchId of branchIds) {
        const branch = db.prepare('SELECT node_id FROM branches WHERE id = ?').get(branchId);
        if (branch) nodeIds.add(branch.node_id);
      }
      return Array.from(nodeIds);
    };

    const path1NodeIds = getNodeIdsFromBranches(path1BranchIds);
    const path2NodeIds = getNodeIdsFromBranches(path2BranchIds);

    const countKeyNodes = (nodeIds) => {
      if (nodeIds.length === 0) return 0;
      const placeholders = nodeIds.map(() => '?').join(',');
      const result = db.prepare(`
        SELECT COUNT(*) as count FROM nodes 
        WHERE id IN (${placeholders}) AND is_key_node = 1
      `).get(...nodeIds);
      return result.count;
    };

    const comparison = {
      path1: {
        id: path1.id,
        name: path1.name,
        branchCount: path1BranchIds.length,
        nodeCount: path1NodeIds.length,
        keyNodeCount: countKeyNodes(path1NodeIds),
        avgSatisfaction: calculateAverage(path1Ratings, 'satisfaction'),
        avgRegret: calculateAverage(path1Ratings, 'regret'),
        avgDifficulty: calculateAverage(path1Ratings, 'difficulty')
      },
      path2: {
        id: path2.id,
        name: path2.name,
        branchCount: path2BranchIds.length,
        nodeCount: path2NodeIds.length,
        keyNodeCount: countKeyNodes(path2NodeIds),
        avgSatisfaction: calculateAverage(path2Ratings, 'satisfaction'),
        avgRegret: calculateAverage(path2Ratings, 'regret'),
        avgDifficulty: calculateAverage(path2Ratings, 'difficulty')
      },
      differences: {
        commonBranches: path1BranchIds.filter(id => path2BranchIds.includes(id)),
        uniqueToPath1: path1BranchIds.filter(id => !path2BranchIds.includes(id)),
        uniqueToPath2: path2BranchIds.filter(id => !path1BranchIds.includes(id))
      }
    };

    res.json(comparison);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/advanced-search', (req, res) => {
  const { 
    keyword, 
    tag, 
    startDate, 
    endDate, 
    isKeyNode,
    minSatisfaction,
    maxSatisfaction,
    minRegret,
    maxRegret,
    minDifficulty,
    maxDifficulty,
    hasBranches,
    hasRelations
  } = req.query;

  try {
    let nodes = [];
    let branches = [];

    let nodeConditions = [];
    let nodeValues = [];
    let branchConditions = [];
    let branchValues = [];

    if (keyword) {
      const searchPattern = `%${keyword}%`;
      nodeConditions.push('(title LIKE ? OR content LIKE ?)');
      nodeValues.push(searchPattern, searchPattern);
      branchConditions.push('(title LIKE ? OR content LIKE ?)');
      branchValues.push(searchPattern, searchPattern);
    }

    if (startDate) {
      nodeConditions.push('date >= ?');
      nodeValues.push(startDate);
    }

    if (endDate) {
      nodeConditions.push('date <= ?');
      nodeValues.push(endDate);
    }

    if (isKeyNode === 'true') {
      nodeConditions.push('is_key_node = 1');
    } else if (isKeyNode === 'false') {
      nodeConditions.push('is_key_node = 0');
    }

    if (minSatisfaction) {
      branchConditions.push('satisfaction >= ?');
      branchValues.push(parseInt(minSatisfaction));
    }

    if (maxSatisfaction) {
      branchConditions.push('satisfaction <= ?');
      branchValues.push(parseInt(maxSatisfaction));
    }

    if (minRegret) {
      branchConditions.push('regret >= ?');
      branchValues.push(parseInt(minRegret));
    }

    if (maxRegret) {
      branchConditions.push('regret <= ?');
      branchValues.push(parseInt(maxRegret));
    }

    if (minDifficulty) {
      branchConditions.push('difficulty >= ?');
      branchValues.push(parseInt(minDifficulty));
    }

    if (maxDifficulty) {
      branchConditions.push('difficulty <= ?');
      branchValues.push(parseInt(maxDifficulty));
    }

    if (hasBranches === 'true') {
      nodeConditions.push(`EXISTS (SELECT 1 FROM branches b WHERE b.node_id = n.id)`);
    } else if (hasBranches === 'false') {
      nodeConditions.push(`NOT EXISTS (SELECT 1 FROM branches b WHERE b.node_id = n.id)`);
    }

    if (hasRelations === 'true') {
      nodeConditions.push(`EXISTS (SELECT 1 FROM relations r WHERE r.source_id = n.id OR r.target_id = n.id)`);
    } else if (hasRelations === 'false') {
      nodeConditions.push(`NOT EXISTS (SELECT 1 FROM relations r WHERE r.source_id = n.id OR r.target_id = n.id)`);
    }

    if (tag) {
      nodes = db.prepare(`
        SELECT n.* FROM nodes n
        JOIN node_tags nt ON n.id = nt.node_id
        JOIN tags t ON nt.tag_id = t.id
        WHERE t.name = ? ${nodeConditions.length > 0 ? 'AND ' + nodeConditions.join(' AND ') : ''}
      `).all(tag, ...nodeValues);

      branches = db.prepare(`
        SELECT b.* FROM branches b
        JOIN branch_tags bt ON b.id = bt.branch_id
        JOIN tags t ON bt.tag_id = t.id
        WHERE t.name = ? ${branchConditions.length > 0 ? 'AND ' + branchConditions.join(' AND ') : ''}
      `).all(tag, ...branchValues);
    } else {
      if (nodeConditions.length > 0) {
        nodes = db.prepare(`SELECT * FROM nodes n WHERE ${nodeConditions.join(' AND ')}`).all(...nodeValues);
      } else {
        nodes = db.prepare('SELECT * FROM nodes').all();
      }

      if (branchConditions.length > 0) {
        branches = db.prepare(`SELECT * FROM branches WHERE ${branchConditions.join(' AND ')}`).all(...branchValues);
      } else {
        branches = db.prepare('SELECT * FROM branches').all();
      }
    }

    for (const node of nodes) {
      node.tags = getTagsForEntity(node.id, 'node_tags', 'node_id');
    }

    for (const branch of branches) {
      branch.tags = getTagsForEntity(branch.id, 'branch_tags', 'branch_id');
    }

    res.json({ nodes, branches });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

function isDescendant(branchId, targetParentId) {
  const children = db.prepare('SELECT id FROM branches WHERE parent_branch_id = ?').all(branchId);
  for (const child of children) {
    if (child.id === targetParentId) return true;
    if (isDescendant(child.id, targetParentId)) return true;
  }
  return false;
}

function getMaxOrderIndex(nodeId, parentBranchId) {
  const result = db.prepare(`
    SELECT MAX(order_index) as max_index FROM branches 
    WHERE node_id = ? AND parent_branch_id IS ?
  `).get(nodeId, parentBranchId);
  return result.max_index || 0;
}

app.put('/api/branches/:id/reorder', (req, res) => {
  const branchId = req.params.id;
  const { newIndex, targetParentId, targetNodeId } = req.body;

  try {
    const branch = db.prepare('SELECT * FROM branches WHERE id = ?').get(branchId);
    if (!branch) {
      return res.status(404).json({ error: '分支不存在' });
    }

    const now = getTimestamp();
    const oldNodeId = branch.node_id;
    const oldParentId = branch.parent_branch_id;
    
    const newNodeId = targetNodeId || oldNodeId;
    const finalTargetParentId = targetParentId !== undefined ? targetParentId : oldParentId;

    const isMovingToDifferentNode = newNodeId !== oldNodeId;
    const isChangingParent = finalTargetParentId !== oldParentId || isMovingToDifferentNode;

    if (isChangingParent) {
      if (finalTargetParentId !== null) {
        const targetParent = db.prepare('SELECT * FROM branches WHERE id = ?').get(finalTargetParentId);
        if (!targetParent) {
          return res.status(404).json({ error: '目标父分支不存在' });
        }
        if (isDescendant(branchId, finalTargetParentId)) {
          return res.status(400).json({ error: '无法将分支移动到其子分支下，会造成循环引用' });
        }
      }

      const oldSiblings = db.prepare(`
        SELECT id, order_index FROM branches 
        WHERE node_id = ? AND parent_branch_id IS ?
        ORDER BY order_index
      `).all(oldNodeId, oldParentId);

      for (let i = 0; i < oldSiblings.length; i++) {
        if (oldSiblings[i].id === branchId) {
          for (let j = i + 1; j < oldSiblings.length; j++) {
            db.prepare('UPDATE branches SET order_index = ? WHERE id = ?').run(j - 1, oldSiblings[j].id);
          }
          break;
        }
      }

      const targetMaxIndex = getMaxOrderIndex(newNodeId, finalTargetParentId);
      const newOrderIndex = newIndex !== undefined ? Math.min(newIndex, targetMaxIndex + 1) : targetMaxIndex + 1;

      db.prepare(`
        UPDATE branches SET 
          node_id = ?, 
          parent_branch_id = ?, 
          order_index = ?, 
          updated_at = ? 
        WHERE id = ?
      `).run(newNodeId, finalTargetParentId, newOrderIndex, now, branchId);

      function updateChildrenNodeId(parentBranchId, newNodeId) {
        const children = db.prepare('SELECT id FROM branches WHERE parent_branch_id = ?').all(parentBranchId);
        for (const child of children) {
          db.prepare('UPDATE branches SET node_id = ? WHERE id = ?').run(newNodeId, child.id);
          updateChildrenNodeId(child.id, newNodeId);
        }
      }
      
      if (isMovingToDifferentNode) {
        updateChildrenNodeId(branchId, newNodeId);
      }

      const targetSiblings = db.prepare(`
        SELECT id, order_index FROM branches 
        WHERE node_id = ? AND parent_branch_id IS ? AND id != ?
        ORDER BY order_index
      `).all(newNodeId, finalTargetParentId, branchId);

      for (let i = 0; i < targetSiblings.length; i++) {
        const newIdx = i >= newOrderIndex ? i + 1 : i;
        if (targetSiblings[i].order_index !== newIdx) {
          db.prepare('UPDATE branches SET order_index = ? WHERE id = ?').run(newIdx, targetSiblings[i].id);
        }
      }
    } else {
      const siblings = db.prepare(`
        SELECT id, order_index FROM branches 
        WHERE node_id = ? AND parent_branch_id IS ?
        ORDER BY order_index
      `).all(oldNodeId, oldParentId);

      let currentIndex = -1;
      for (let i = 0; i < siblings.length; i++) {
        if (siblings[i].id === branchId) {
          currentIndex = i;
          break;
        }
      }

      if (currentIndex === -1 || newIndex === undefined) {
        return res.json(getBranchById(branchId));
      }

      const validNewIndex = Math.max(0, Math.min(newIndex, siblings.length - 1));
      if (validNewIndex === currentIndex) {
        return res.json(getBranchById(branchId));
      }

      const removedBranch = siblings.splice(currentIndex, 1)[0];
      siblings.splice(validNewIndex, 0, removedBranch);

      for (let i = 0; i < siblings.length; i++) {
        db.prepare('UPDATE branches SET order_index = ?, updated_at = ? WHERE id = ?').run(i, now, siblings[i].id);
      }
    }

    const updatedBranch = getBranchById(branchId);
    res.json(updatedBranch);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/branches/:id/collapse', (req, res) => {
  const branchId = req.params.id;
  const { is_collapsed } = req.body;

  try {
    const branch = db.prepare('SELECT * FROM branches WHERE id = ?').get(branchId);
    if (!branch) {
      return res.status(404).json({ error: '分支不存在' });
    }

    const now = getTimestamp();
    db.prepare('UPDATE branches SET is_collapsed = ?, updated_at = ? WHERE id = ?').run(
      is_collapsed ? 1 : 0,
      now,
      branchId
    );

    const updatedBranch = getBranchById(branchId);
    res.json(updatedBranch);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/nodes/:id/position', (req, res) => {
  const nodeId = req.params.id;
  const { position_x, position_y } = req.body;

  try {
    const node = db.prepare('SELECT * FROM nodes WHERE id = ?').get(nodeId);
    if (!node) {
      return res.status(404).json({ error: '节点不存在' });
    }

    const now = getTimestamp();
    db.prepare('UPDATE nodes SET position_x = ?, position_y = ?, updated_at = ? WHERE id = ?').run(
      position_x || 0,
      position_y || 0,
      now,
      nodeId
    );

    const updatedNode = db.prepare('SELECT * FROM nodes WHERE id = ?').get(nodeId);
    updatedNode.tags = getTagsForEntity(nodeId, 'node_tags', 'node_id');
    updatedNode.branches = getBranchesWithTags(nodeId, null);
    res.json(updatedNode);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/relations', (req, res) => {
  try {
    const relations = db.prepare('SELECT * FROM relations ORDER BY created_at').all();
    res.json(relations);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/nodes/:nodeId/relations', (req, res) => {
  const nodeId = req.params.nodeId;

  try {
    const node = db.prepare('SELECT * FROM nodes WHERE id = ?').get(nodeId);
    if (!node) {
      return res.status(404).json({ error: '节点不存在' });
    }

    const outgoingRelations = db.prepare(`
      SELECT r.*, 
        s.title as source_title, s.date as source_date,
        t.title as target_title, t.date as target_date
      FROM relations r
      JOIN nodes s ON r.source_id = s.id
      JOIN nodes t ON r.target_id = t.id
      WHERE r.source_id = ?
    `).all(nodeId);

    const incomingRelations = db.prepare(`
      SELECT r.*, 
        s.title as source_title, s.date as source_date,
        t.title as target_title, t.date as target_date
      FROM relations r
      JOIN nodes s ON r.source_id = s.id
      JOIN nodes t ON r.target_id = t.id
      WHERE r.target_id = ?
    `).all(nodeId);

    res.json({
      outgoing: outgoingRelations,
      incoming: incomingRelations
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/relations', (req, res) => {
  const { source_id, target_id, type = 'compare' } = req.body;

  if (!source_id || !target_id) {
    return res.status(400).json({ error: 'source_id 和 target_id 为必填项' });
  }

  if (source_id === target_id) {
    return res.status(400).json({ error: '不能创建自引用关系' });
  }

  const validTypes = ['cause', 'effect', 'compare'];
  if (!validTypes.includes(type)) {
    return res.status(400).json({ error: 'type 必须是 cause、effect 或 compare' });
  }

  try {
    const source = db.prepare('SELECT * FROM nodes WHERE id = ?').get(source_id);
    const target = db.prepare('SELECT * FROM nodes WHERE id = ?').get(target_id);

    if (!source || !target) {
      return res.status(404).json({ error: '源节点或目标节点不存在' });
    }

    const id = uuidv4();
    const now = getTimestamp();

    db.prepare(`
      INSERT INTO relations (id, source_id, target_id, type, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, source_id, target_id, type, now);

    const newRelation = db.prepare('SELECT * FROM relations WHERE id = ?').get(id);
    res.status(201).json(newRelation);
  } catch (err) {
    if (err.message.includes('UNIQUE constraint')) {
      return res.status(400).json({ error: '该类型的关系已存在' });
    }
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/relations/:id', (req, res) => {
  const relationId = req.params.id;

  try {
    const relation = db.prepare('SELECT * FROM relations WHERE id = ?').get(relationId);
    if (!relation) {
      return res.status(404).json({ error: '关系不存在' });
    }

    db.prepare('DELETE FROM relations WHERE id = ?').run(relationId);
    res.json({ message: '关系已删除', id: relationId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/snapshots', (req, res) => {
  try {
    const snapshots = db.prepare('SELECT id, name, description, created_at FROM snapshots ORDER BY created_at DESC').all();
    res.json(snapshots);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/snapshots/:id', (req, res) => {
  const snapshotId = req.params.id;

  try {
    const snapshot = db.prepare('SELECT * FROM snapshots WHERE id = ?').get(snapshotId);
    if (!snapshot) {
      return res.status(404).json({ error: '快照不存在' });
    }

    snapshot.data = JSON.parse(snapshot.data);
    res.json(snapshot);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/snapshots', (req, res) => {
  const { name, description } = req.body;

  if (!name) {
    return res.status(400).json({ error: '快照名称为必填项' });
  }

  try {
    const nodes = db.prepare('SELECT * FROM nodes ORDER BY date').all();
    const branches = db.prepare('SELECT * FROM branches').all();
    const tags = db.prepare('SELECT * FROM tags').all();
    const nodeTags = db.prepare('SELECT * FROM node_tags').all();
    const branchTags = db.prepare('SELECT * FROM branch_tags').all();
    const relations = db.prepare('SELECT * FROM relations').all();
    const paths = db.prepare('SELECT * FROM paths').all();
    const pathBranches = db.prepare('SELECT * FROM path_branches').all();

    const data = {
      nodes,
      branches,
      tags,
      nodeTags,
      branchTags,
      relations,
      paths,
      pathBranches,
      version: 1,
      created_at: getTimestamp()
    };

    const id = uuidv4();
    const now = getTimestamp();

    db.prepare(`
      INSERT INTO snapshots (id, name, description, data, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, name, description || '', JSON.stringify(data), now);

    const newSnapshot = db.prepare('SELECT id, name, description, created_at FROM snapshots WHERE id = ?').get(id);
    res.status(201).json(newSnapshot);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/snapshots/:id/restore', (req, res) => {
  const snapshotId = req.params.id;

  try {
    const snapshot = db.prepare('SELECT * FROM snapshots WHERE id = ?').get(snapshotId);
    if (!snapshot) {
      return res.status(404).json({ error: '快照不存在' });
    }

    const data = JSON.parse(snapshot.data);

    db.prepare('DELETE FROM path_branches').run();
    db.prepare('DELETE FROM paths').run();
    db.prepare('DELETE FROM relations').run();
    db.prepare('DELETE FROM branch_tags').run();
    db.prepare('DELETE FROM node_tags').run();
    db.prepare('DELETE FROM tags').run();
    db.prepare('DELETE FROM branches').run();
    db.prepare('DELETE FROM nodes').run();

    for (const node of data.nodes) {
      db.prepare(`
        INSERT INTO nodes (id, title, content, date, is_key_node, position_x, position_y, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        node.id, node.title, node.content, node.date,
        node.is_key_node || 0,
        node.position_x || 0,
        node.position_y || 0,
        node.created_at, node.updated_at
      );
    }

    for (const branch of data.branches) {
      db.prepare(`
        INSERT INTO branches (id, node_id, parent_branch_id, title, content, satisfaction, regret, difficulty, order_index, is_collapsed, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        branch.id, branch.node_id, branch.parent_branch_id,
        branch.title, branch.content,
        branch.satisfaction, branch.regret, branch.difficulty,
        branch.order_index || 0,
        branch.is_collapsed || 0,
        branch.created_at, branch.updated_at
      );
    }

    for (const tag of data.tags) {
      db.prepare('INSERT INTO tags (id, name, color) VALUES (?, ?, ?)').run(
        tag.id, tag.name, tag.color
      );
    }

    for (const nt of data.nodeTags) {
      db.prepare('INSERT INTO node_tags (node_id, tag_id) VALUES (?, ?)').run(
        nt.node_id, nt.tag_id
      );
    }

    for (const bt of data.branchTags) {
      db.prepare('INSERT INTO branch_tags (branch_id, tag_id) VALUES (?, ?)').run(
        bt.branch_id, bt.tag_id
      );
    }

    for (const rel of data.relations) {
      db.prepare(`
        INSERT INTO relations (id, source_id, target_id, type, created_at)
        VALUES (?, ?, ?, ?, ?)
      `).run(rel.id, rel.source_id, rel.target_id, rel.type, rel.created_at);
    }

    for (const path of data.paths) {
      db.prepare(`
        INSERT INTO paths (id, name, description, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?)
      `).run(path.id, path.name, path.description, path.created_at, path.updated_at);
    }

    for (const pb of data.pathBranches) {
      db.prepare(`
        INSERT INTO path_branches (id, path_id, branch_id, order_index)
        VALUES (?, ?, ?, ?)
      `).run(pb.id, pb.path_id, pb.branch_id, pb.order_index);
    }

    res.json({ message: '快照已恢复', snapshotId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/snapshots/:id', (req, res) => {
  const snapshotId = req.params.id;

  try {
    const snapshot = db.prepare('SELECT * FROM snapshots WHERE id = ?').get(snapshotId);
    if (!snapshot) {
      return res.status(404).json({ error: '快照不存在' });
    }

    db.prepare('DELETE FROM snapshots WHERE id = ?').run(snapshotId);
    res.json({ message: '快照已删除', id: snapshotId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/nodes/:id/style', (req, res) => {
  const nodeId = req.params.id;
  const { color, size } = req.body;

  try {
    const node = db.prepare('SELECT * FROM nodes WHERE id = ?').get(nodeId);
    if (!node) {
      return res.status(404).json({ error: '节点不存在' });
    }

    const now = getTimestamp();
    const updates = [];
    const values = [];

    if (color !== undefined) {
      updates.push('color = ?');
      values.push(color);
    }
    if (size !== undefined) {
      updates.push('size = ?');
      values.push(size);
    }

    if (updates.length > 0) {
      updates.push('updated_at = ?');
      values.push(now, nodeId);
      db.prepare(`UPDATE nodes SET ${updates.join(', ')} WHERE id = ?`).run(...values);
    }

    const updatedNode = db.prepare('SELECT * FROM nodes WHERE id = ?').get(nodeId);
    updatedNode.tags = getTagsForEntity(nodeId, 'node_tags', 'node_id');
    updatedNode.branches = getBranchesWithTags(nodeId, null);
    res.json(updatedNode);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/nodes/batch-delete', (req, res) => {
  const { nodeIds } = req.body;

  if (!nodeIds || !Array.isArray(nodeIds) || nodeIds.length === 0) {
    return res.status(400).json({ error: 'nodeIds 数组为必填项' });
  }

  try {
    const placeholders = nodeIds.map(() => '?').join(',');
    
    const relationsToDelete = db.prepare(`
      SELECT id FROM relations WHERE source_id IN (${placeholders}) OR target_id IN (${placeholders})
    `).all(...nodeIds, ...nodeIds);

    const relationIds = relationsToDelete.map(r => r.id);
    if (relationIds.length > 0) {
      const relPlaceholders = relationIds.map(() => '?').join(',');
      db.prepare(`DELETE FROM relations WHERE id IN (${relPlaceholders})`).run(...relationIds);
    }

    const groupNodePlaceholders = nodeIds.map(() => '?').join(',');
    db.prepare(`DELETE FROM group_nodes WHERE node_id IN (${groupNodePlaceholders})`).run(...nodeIds);

    for (const nodeId of nodeIds) {
      db.prepare('DELETE FROM node_tags WHERE node_id = ?').run(nodeId);
      db.prepare('DELETE FROM branch_tags WHERE branch_id IN (SELECT id FROM branches WHERE node_id = ?)').run(nodeId);
      db.prepare('DELETE FROM branches WHERE node_id = ?').run(nodeId);
      db.prepare('DELETE FROM nodes WHERE id = ?').run(nodeId);
    }

    res.json({ message: '批量删除成功', deletedCount: nodeIds.length, deletedIds: nodeIds });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/nodes/batch-update-tags', (req, res) => {
  const { nodeIds, tags } = req.body;

  if (!nodeIds || !Array.isArray(nodeIds) || nodeIds.length === 0) {
    return res.status(400).json({ error: 'nodeIds 数组为必填项' });
  }

  try {
    for (const nodeId of nodeIds) {
      db.prepare('DELETE FROM node_tags WHERE node_id = ?').run(nodeId);
      
      if (tags && tags.length > 0) {
        for (const tagName of tags) {
          let tag = db.prepare('SELECT * FROM tags WHERE name = ?').get(tagName);
          if (!tag) {
            const tagId = uuidv4();
            db.prepare('INSERT INTO tags (id, name) VALUES (?, ?)').run(tagId, tagName);
            tag = { id: tagId };
          }
          db.prepare('INSERT INTO node_tags (node_id, tag_id) VALUES (?, ?)').run(nodeId, tag.id);
        }
      }
    }

    const updatedNodes = [];
    for (const nodeId of nodeIds) {
      const node = db.prepare('SELECT * FROM nodes WHERE id = ?').get(nodeId);
      if (node) {
        node.tags = getTagsForEntity(nodeId, 'node_tags', 'node_id');
        node.branches = getBranchesWithTags(nodeId, null);
        updatedNodes.push(node);
      }
    }

    res.json({ message: '批量更新标签成功', nodes: updatedNodes });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/relations/:id', (req, res) => {
  const relationId = req.params.id;
  const { type } = req.body;

  try {
    const relation = db.prepare('SELECT * FROM relations WHERE id = ?').get(relationId);
    if (!relation) {
      return res.status(404).json({ error: '关系不存在' });
    }

    const validTypes = ['cause', 'effect', 'compare'];
    if (type !== undefined && !validTypes.includes(type)) {
      return res.status(400).json({ error: 'type 必须是 cause、effect 或 compare' });
    }

    if (type !== undefined) {
      db.prepare('UPDATE relations SET type = ? WHERE id = ?').run(type, relationId);
    }

    const updatedRelation = db.prepare('SELECT * FROM relations WHERE id = ?').get(relationId);
    res.json(updatedRelation);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

function getGroupById(groupId) {
  const group = db.prepare('SELECT * FROM groups WHERE id = ?').get(groupId);
  if (!group) return null;

  const nodeIds = db.prepare(`
    SELECT gn.node_id 
    FROM group_nodes gn 
    WHERE gn.group_id = ? 
    ORDER BY gn.order_index
  `).all(groupId);

  group.node_ids = nodeIds.map(n => n.node_id);

  group.nodes = nodeIds.map(n => {
    const node = db.prepare('SELECT id, title, date, position_x, position_y, color, size FROM nodes WHERE id = ?').get(n.node_id);
    if (node) {
      node.tags = getTagsForEntity(node.id, 'node_tags', 'node_id');
    }
    return node;
  }).filter(n => n);

  return group;
}

app.get('/api/groups', (req, res) => {
  try {
    const groups = db.prepare('SELECT * FROM groups ORDER BY created_at').all();
    
    for (const group of groups) {
      const nodeIds = db.prepare(`
        SELECT gn.node_id 
        FROM group_nodes gn 
        WHERE gn.group_id = ? 
        ORDER BY gn.order_index
      `).all(group.id);
      group.node_ids = nodeIds.map(n => n.node_id);
    }
    
    res.json(groups);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/groups/:id', (req, res) => {
  try {
    const group = getGroupById(req.params.id);
    if (!group) {
      return res.status(404).json({ error: '分组不存在' });
    }
    res.json(group);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/groups', (req, res) => {
  const { name, color, node_ids = [] } = req.body;

  if (!name) {
    return res.status(400).json({ error: '分组名称为必填项' });
  }

  try {
    const id = uuidv4();
    const now = getTimestamp();

    db.prepare(`
      INSERT INTO groups (id, name, color, is_collapsed, created_at, updated_at)
      VALUES (?, ?, ?, 0, ?, ?)
    `).run(id, name, color || '#8B5CF6', now, now);

    for (let i = 0; i < node_ids.length; i++) {
      const gnId = uuidv4();
      db.prepare(`
        INSERT INTO group_nodes (id, group_id, node_id, order_index)
        VALUES (?, ?, ?, ?)
      `).run(gnId, id, node_ids[i], i);
    }

    const newGroup = getGroupById(id);
    res.status(201).json(newGroup);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/groups/:id', (req, res) => {
  const groupId = req.params.id;
  const { name, color, is_collapsed, node_ids } = req.body;

  try {
    const group = db.prepare('SELECT * FROM groups WHERE id = ?').get(groupId);
    if (!group) {
      return res.status(404).json({ error: '分组不存在' });
    }

    const now = getTimestamp();
    const updates = [];
    const values = [];

    if (name !== undefined) {
      updates.push('name = ?');
      values.push(name);
    }
    if (color !== undefined) {
      updates.push('color = ?');
      values.push(color);
    }
    if (is_collapsed !== undefined) {
      updates.push('is_collapsed = ?');
      values.push(is_collapsed ? 1 : 0);
    }

    if (updates.length > 0) {
      updates.push('updated_at = ?');
      values.push(now, groupId);
      db.prepare(`UPDATE groups SET ${updates.join(', ')} WHERE id = ?`).run(...values);
    }

    if (node_ids !== undefined) {
      db.prepare('DELETE FROM group_nodes WHERE group_id = ?').run(groupId);
      
      for (let i = 0; i < node_ids.length; i++) {
        const gnId = uuidv4();
        db.prepare(`
          INSERT INTO group_nodes (id, group_id, node_id, order_index)
          VALUES (?, ?, ?, ?)
        `).run(gnId, groupId, node_ids[i], i);
      }
    }

    const updatedGroup = getGroupById(groupId);
    res.json(updatedGroup);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/groups/:id', (req, res) => {
  const groupId = req.params.id;

  try {
    const group = db.prepare('SELECT * FROM groups WHERE id = ?').get(groupId);
    if (!group) {
      return res.status(404).json({ error: '分组不存在' });
    }

    db.prepare('DELETE FROM group_nodes WHERE group_id = ?').run(groupId);
    db.prepare('DELETE FROM groups WHERE id = ?').run(groupId);

    res.json({ message: '分组已删除', id: groupId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/groups/:id/add-nodes', (req, res) => {
  const groupId = req.params.id;
  const { node_ids } = req.body;

  if (!node_ids || !Array.isArray(node_ids) || node_ids.length === 0) {
    return res.status(400).json({ error: 'node_ids 数组为必填项' });
  }

  try {
    const group = db.prepare('SELECT * FROM groups WHERE id = ?').get(groupId);
    if (!group) {
      return res.status(404).json({ error: '分组不存在' });
    }

    const maxOrderResult = db.prepare(`
      SELECT MAX(order_index) as max_index FROM group_nodes WHERE group_id = ?
    `).get(groupId);
    let nextOrder = (maxOrderResult.max_index || 0) + 1;

    for (const nodeId of node_ids) {
      const existing = db.prepare(`
        SELECT id FROM group_nodes WHERE group_id = ? AND node_id = ?
      `).get(groupId, nodeId);
      
      if (!existing) {
        const gnId = uuidv4();
        db.prepare(`
          INSERT INTO group_nodes (id, group_id, node_id, order_index)
          VALUES (?, ?, ?, ?)
        `).run(gnId, groupId, nodeId, nextOrder);
        nextOrder++;
      }
    }

    const updatedGroup = getGroupById(groupId);
    res.json(updatedGroup);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/groups/:id/remove-nodes', (req, res) => {
  const groupId = req.params.id;
  const { node_ids } = req.body;

  if (!node_ids || !Array.isArray(node_ids) || node_ids.length === 0) {
    return res.status(400).json({ error: 'node_ids 数组为必填项' });
  }

  try {
    const group = db.prepare('SELECT * FROM groups WHERE id = ?').get(groupId);
    if (!group) {
      return res.status(404).json({ error: '分组不存在' });
    }

    const placeholders = node_ids.map(() => '?').join(',');
    db.prepare(`DELETE FROM group_nodes WHERE group_id = ? AND node_id IN (${placeholders})`).run(groupId, ...node_ids);

    const updatedGroup = getGroupById(groupId);
    res.json(updatedGroup);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

async function startServer() {
  try {
    await db.init();
    app.listen(PORT, () => {
      console.log(`服务器运行在 http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('数据库初始化失败:', err);
    process.exit(1);
  }
}

startServer();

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
    ORDER BY created_at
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
    maxDifficulty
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
        nodes = db.prepare(`SELECT * FROM nodes WHERE ${nodeConditions.join(' AND ')}`).all(...nodeValues);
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
